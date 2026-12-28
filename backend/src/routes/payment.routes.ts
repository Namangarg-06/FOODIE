import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { env, isRazorpayConfigured } from "../config/env";
import { getRazorpayClient, verifyRazorpaySignature, verifyWebhookSignature } from "../config/razorpay";
import { AuthRequest, requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/error";
import { emitAdminsEvent, emitOrderEvent, emitRestaurantEvent } from "../utils/socket";
import { sendPushNotification } from "../config/fcm";

const router = Router();

router.post("/razorpay/create-order", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const orderId = z.string().uuid().parse(req.body?.orderId);
    const order = await prisma.order.findFirst({
      where: { id: orderId, userId: req.user!.id },
      include: { restaurant: true },
    });
    if (!order) throw new AppError("Order not found", 404);
    if (order.paymentStatus === "PAID") throw new AppError("Order is already paid", 400);

    const amountPaise = Math.round(Number(order.totalAmount) * 100);
    const rzp = getRazorpayClient();

    if (!rzp) {
      // Safe Sandbox Mode — NEVER marks order paid automatically!
      const sandboxOrderId = `order_sandbox_${Date.now()}`;
      await prisma.payment.create({
        data: {
          orderId: order.id,
          razorpayOrderId: sandboxOrderId,
          method: order.paymentMethod,
          status: "PENDING",
          amountPaise,
          currency: "INR",
          isSandbox: true,
        },
      });
      res.json({
        success: true,
        data: {
          mode: "SANDBOX",
          message: "Razorpay keys missing in .env. No real payment charged or faked.",
          razorpayOrderId: sandboxOrderId,
          amountPaise,
          currency: "INR",
        },
      });
      return;
    }

    const rzpOrder = await rzp.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: order.orderNumber,
      notes: { orderId: order.id, userId: req.user!.id },
    });

    await prisma.payment.create({
      data: {
        orderId: order.id,
        razorpayOrderId: rzpOrder.id,
        method: order.paymentMethod,
        status: "PROCESSING",
        amountPaise,
        currency: "INR",
        isSandbox: false,
      },
    });

    res.json({
      success: true,
      data: {
        mode: "RAZORPAY",
        keyId: env.RAZORPAY_KEY_ID,
        razorpayOrderId: rzpOrder.id,
        amountPaise,
        currency: "INR",
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/razorpay/verify", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const body = z
      .object({
        orderId: z.string().uuid(),
        razorpayOrderId: z.string().min(5),
        razorpayPaymentId: z.string().min(5),
        razorpaySignature: z.string().min(10),
      })
      .parse(req.body);

    const payment = await prisma.payment.findUnique({
      where: { razorpayOrderId: body.razorpayOrderId },
      include: { order: { include: { restaurant: true } } },
    });
    if (!payment || payment.orderId !== body.orderId || payment.order.userId !== req.user!.id) {
      throw new AppError("Payment record mismatch", 404);
    }
    if (payment.status === "PAID") {
      res.json({ success: true, data: payment.order, duplicate: true });
      return;
    }
    if (!isRazorpayConfigured()) {
      throw new AppError("Razorpay live/test secret not configured. Cannot verify signature.", 400);
    }

    const valid = verifyRazorpaySignature(
      body.razorpayOrderId,
      body.razorpayPaymentId,
      body.razorpaySignature,
    );
    if (!valid) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED", failureReason: "Signature verification failed" },
      });
      throw new AppError("Invalid payment signature", 400);
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "PAID",
          razorpayPaymentId: body.razorpayPaymentId,
          razorpaySignature: body.razorpaySignature,
        },
      });
      const ord = await tx.order.update({
        where: { id: payment.orderId },
        data: { status: "PLACED", paymentStatus: "PAID" },
      });
      await tx.orderStatusHistory.create({
        data: { orderId: ord.id, status: "PLACED", note: "Payment verified via Razorpay" },
      });
      return ord;
    });

    emitRestaurantEvent(updated.restaurantId, "order:new", updated);
    emitAdminsEvent("order:new", updated);
    emitOrderEvent(updated.id, "order:status", { orderId: updated.id, status: "PLACED" });
    await sendPushNotification({
      userId: payment.order.restaurant.ownerId,
      title: "New Paid Order!",
      body: `Order #${updated.orderNumber} worth ₹${updated.totalAmount}`,
      data: { orderId: updated.id },
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// Razorpay Webhook (uses rawBody captured in app.ts)
router.post("/razorpay/webhook", async (req: AuthRequest, res, next) => {
  try {
    const signature = String(req.headers["x-razorpay-signature"] || "");
    const rawBody = req.rawBody;
    if (!rawBody || !verifyWebhookSignature(rawBody, signature)) {
      res.status(400).json({ success: false, message: "Invalid webhook signature" });
      return;
    }

    const eventId = String(req.headers["x-razorpay-event-id"] || req.body?.payload?.payment?.entity?.id || "");
    if (!eventId) {
      res.status(400).json({ success: false, message: "Missing event id" });
      return;
    }

    const seen = await prisma.webhookEvent.findUnique({ where: { eventId } });
    if (seen) {
      res.json({ success: true, duplicate: true });
      return;
    }

    const eventType = String(req.body?.event || "unknown");
    await prisma.webhookEvent.create({ data: { eventId, eventType, payload: req.body } });

    const rzpOrderId = req.body?.payload?.payment?.entity?.order_id;
    const rzpPaymentId = req.body?.payload?.payment?.entity?.id;

    if (eventType === "payment.captured" && rzpOrderId) {
      const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: rzpOrderId } });
      if (payment && payment.status !== "PAID") {
        await prisma.$transaction([
          prisma.payment.update({
            where: { id: payment.id },
            data: { status: "PAID", razorpayPaymentId: rzpPaymentId },
          }),
          prisma.order.update({
            where: { id: payment.orderId },
            data: { status: "PLACED", paymentStatus: "PAID" },
          }),
        ]);
      }
    } else if (eventType === "payment.failed" && rzpOrderId) {
      await prisma.payment.updateMany({
        where: { razorpayOrderId: rzpOrderId, status: { not: "PAID" } },
        data: { status: "FAILED", failureReason: "Reported failed by webhook" },
      });
    }

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
