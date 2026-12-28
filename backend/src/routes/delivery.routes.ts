import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AuthRequest, requireAuth, requireRoles } from "../middleware/auth";
import { AppError } from "../middleware/error";
import { emitOrderEvent } from "../utils/socket";
import { sendPushNotification } from "../config/fcm";

const router = Router();
router.use(requireAuth, requireRoles("DELIVERY_PARTNER", "ADMIN"));

async function getPartner(userId: string) {
  let p = await prisma.deliveryPartner.findUnique({ where: { userId } });
  if (!p) {
    p = await prisma.deliveryPartner.create({ data: { userId, approvalStatus: "PENDING" } });
  }
  return p;
}

router.get("/me", async (req: AuthRequest, res, next) => {
  try {
    const partner = await getPartner(req.user!.id);
    res.json({ success: true, data: partner });
  } catch (err) {
    next(err);
  }
});

router.patch("/me", async (req: AuthRequest, res, next) => {
  try {
    const partner = await getPartner(req.user!.id);
    const body = z
      .object({
        vehicleType: z.string().optional(),
        vehicleNumber: z.string().optional(),
        licenseNumber: z.string().optional(),
        licenseUrl: z.string().optional(),
        idProofUrl: z.string().optional(),
        isOnline: z.boolean().optional(),
      })
      .parse(req.body);
    const updated = await prisma.deliveryPartner.update({ where: { id: partner.id }, data: body });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.get("/offers", async (req: AuthRequest, res, next) => {
  try {
    const partner = await getPartner(req.user!.id);
    if (partner.approvalStatus !== "APPROVED") {
      res.json({ success: true, data: [], notice: "Awaiting admin KYC approval" });
      return;
    }
    const orders = await prisma.order.findMany({
      where: { status: "READY_FOR_PICKUP", assignment: null },
      include: { restaurant: { select: { name: true, area: true, address: true, lat: true, lng: true } } },
      orderBy: { updatedAt: "asc" },
    });
    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
});

router.post("/offers/:orderId/accept", async (req: AuthRequest, res, next) => {
  try {
    const partner = await getPartner(req.user!.id);
    if (partner.approvalStatus !== "APPROVED") throw new AppError("Partner KYC not approved", 403);

    const assigned = await prisma.$transaction(async (tx) => {
      const claim = await tx.order.updateMany({
        where: { id: req.params.orderId, status: "READY_FOR_PICKUP" },
        data: { status: "RIDER_ASSIGNED" },
      });
      if (claim.count === 0) throw new AppError("Order already claimed by another rider", 409);

      const order = await tx.order.findUniqueOrThrow({ where: { id: req.params.orderId } });
      const assignment = await tx.deliveryAssignment.create({
        data: {
          orderId: order.id,
          partnerId: partner.id,
          status: "ASSIGNED",
          payout: order.riderEarning,
        },
      });
      await tx.orderStatusHistory.create({
        data: { orderId: order.id, status: "RIDER_ASSIGNED", note: `Rider ${req.user!.name} assigned`, actorId: req.user!.id },
      });
      return { order, assignment };
    });

    emitOrderEvent(assigned.order.id, "order:status", { orderId: assigned.order.id, status: "RIDER_ASSIGNED" });
    await sendPushNotification({
      userId: assigned.order.userId,
      title: "Delivery Partner Assigned!",
      body: `${req.user!.name} is heading to pick up your order.`,
      data: { orderId: assigned.order.id },
    });
    res.json({ success: true, data: assigned });
  } catch (err) {
    next(err);
  }
});

router.get("/active", async (req: AuthRequest, res, next) => {
  try {
    const partner = await getPartner(req.user!.id);
    const active = await prisma.deliveryAssignment.findFirst({
      where: { partnerId: partner.id, status: { in: ["ASSIGNED", "PICKED_UP"] } },
      include: {
        order: { include: { restaurant: true, address: true, items: true, user: { select: { name: true, phone: true } } } },
      },
    });
    res.json({ success: true, data: active });
  } catch (err) {
    next(err);
  }
});

router.post("/orders/:orderId/pickup", async (req: AuthRequest, res, next) => {
  try {
    const otp = z.string().length(4).parse(req.body?.otp);
    const partner = await getPartner(req.user!.id);
    const assignment = await prisma.deliveryAssignment.findFirst({
      where: { orderId: req.params.orderId, partnerId: partner.id },
      include: { order: true },
    });
    if (!assignment) throw new AppError("Assignment not found", 404);
    if (assignment.order.pickupOtp !== otp) throw new AppError("Invalid Pickup OTP", 400);

    await prisma.$transaction([
      prisma.deliveryAssignment.update({ where: { id: assignment.id }, data: { status: "PICKED_UP", pickedUpAt: new Date() } }),
      prisma.order.update({ where: { id: assignment.orderId }, data: { status: "OUT_FOR_DELIVERY" } }),
      prisma.orderStatusHistory.create({ data: { orderId: assignment.orderId, status: "OUT_FOR_DELIVERY", actorId: req.user!.id } }),
    ]);

    emitOrderEvent(assignment.orderId, "order:status", { orderId: assignment.orderId, status: "OUT_FOR_DELIVERY" });
    res.json({ success: true, message: "Pickup verified! Out for delivery." });
  } catch (err) {
    next(err);
  }
});

router.post("/orders/:orderId/deliver", async (req: AuthRequest, res, next) => {
  try {
    const otp = z.string().length(4).parse(req.body?.otp);
    const partner = await getPartner(req.user!.id);
    const assignment = await prisma.deliveryAssignment.findFirst({
      where: { orderId: req.params.orderId, partnerId: partner.id },
      include: { order: true },
    });
    if (!assignment) throw new AppError("Assignment not found", 404);
    if (assignment.order.deliveryOtp !== otp) throw new AppError("Invalid Delivery OTP", 400);

    await prisma.$transaction([
      prisma.deliveryAssignment.update({ where: { id: assignment.id }, data: { status: "DELIVERED", deliveredAt: new Date() } }),
      prisma.deliveryPartner.update({ where: { id: partner.id }, data: { totalTrips: { increment: 1 } } }),
      prisma.order.update({
        where: { id: assignment.orderId },
        data: {
          status: "DELIVERED",
          ...(assignment.order.paymentMethod === "COD" ? { paymentStatus: "PAID" } : {}),
        },
      }),
      prisma.orderStatusHistory.create({ data: { orderId: assignment.orderId, status: "DELIVERED", actorId: req.user!.id } }),
    ]);

    emitOrderEvent(assignment.orderId, "order:status", { orderId: assignment.orderId, status: "DELIVERED" });
    await sendPushNotification({
      userId: assignment.order.userId,
      title: "Order Delivered! Enjoy your meal",
      body: `Order #${assignment.order.orderNumber} has been handed over.`,
      data: { orderId: assignment.orderId },
    });
    res.json({ success: true, message: "Order delivered successfully!" });
  } catch (err) {
    next(err);
  }
});

router.post("/orders/:orderId/fail", async (req: AuthRequest, res, next) => {
  try {
    const reason = z.string().min(3).max(200).parse(req.body?.reason);
    const partner = await getPartner(req.user!.id);
    const assignment = await prisma.deliveryAssignment.findFirst({
      where: { orderId: req.params.orderId, partnerId: partner.id },
    });
    if (!assignment) throw new AppError("Assignment not found", 404);
    await prisma.$transaction([
      prisma.deliveryAssignment.update({ where: { id: assignment.id }, data: { status: "FAILED", failReason: reason } }),
      prisma.order.update({ where: { id: assignment.orderId }, data: { status: "FAILED_DELIVERY", cancelReason: reason } }),
      prisma.orderStatusHistory.create({ data: { orderId: assignment.orderId, status: "FAILED_DELIVERY", note: reason, actorId: req.user!.id } }),
    ]);
    res.json({ success: true, message: "Failed delivery reported" });
  } catch (err) {
    next(err);
  }
});

router.get("/earnings", async (req: AuthRequest, res, next) => {
  try {
    const partner = await getPartner(req.user!.id);
    const history = await prisma.deliveryAssignment.findMany({
      where: { partnerId: partner.id, status: "DELIVERED" },
      include: { order: { select: { orderNumber: true, totalAmount: true, paymentMethod: true, createdAt: true } } },
      orderBy: { deliveredAt: "desc" },
    });
    const totalEarned = history.reduce((s, h) => s + Number(h.payout) + Number(h.incentive), 0);
    res.json({ success: true, data: { totalTrips: history.length, totalEarned, history } });
  } catch (err) {
    next(err);
  }
});

export default router;
