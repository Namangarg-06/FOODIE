import { Router } from "express";
import { z } from "zod";
import { OrderStatus, PaymentMethod, PaymentStatus, Prisma, RewardTxType } from "@prisma/client";
import { prisma } from "../config/prisma";
import { AuthRequest, requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/error";
import { calculateDistanceKm, calculateOrderPricing } from "../utils/pricing";
import { generateCode, generateNumericOtp, generateOrderNumber } from "../utils/otp";
import { emitAdminsEvent, emitOrderEvent, emitRestaurantEvent } from "../utils/socket";
import { sendPushNotification } from "../config/fcm";

const router = Router();
router.use(requireAuth);

const placeOrderSchema = z.object({
  addressId: z.string().uuid(),
  paymentMethod: z.enum(["RAZORPAY", "UPI", "CARD", "NET_BANKING", "COD"]),
  cookingInstructions: z.string().max(240).optional(),
  deliveryNotes: z.string().max(240).optional(),
  scheduledFor: z.string().datetime().optional(),
  redeemPoints: z.number().int().min(0).default(0),
  groupOrderId: z.string().uuid().optional(),
});

router.post("/", async (req: AuthRequest, res, next) => {
  try {
    const idempotencyKey =
      typeof req.headers["idempotency-key"] === "string" ? req.headers["idempotency-key"] : undefined;

    if (idempotencyKey) {
      const existing = await prisma.order.findUnique({
        where: { idempotencyKey },
        include: { items: true, restaurant: true },
      });
      if (existing && existing.userId === req.user!.id) {
        res.status(200).json({ success: true, data: existing, idempotent: true });
        return;
      }
    }

    const body = placeOrderSchema.parse(req.body);
    const config = await prisma.platformConfig.findUnique({ where: { id: "default" } });
    if (config && !config.ordersEnabled) {
      throw new AppError("Ordering is currently paused by DINE FAST admin", 503);
    }

    const [cart, address, user] = await Promise.all([
      prisma.cart.findUnique({
        where: { userId: req.user!.id },
        include: { restaurant: true, items: { include: { menuItem: true } } },
      }),
      prisma.address.findFirst({ where: { id: body.addressId, userId: req.user!.id } }),
      prisma.user.findUnique({ where: { id: req.user!.id } }),
    ]);

    if (!cart || !cart.restaurant || cart.items.length === 0) {
      throw new AppError("Your cart is empty", 400);
    }
    if (!cart.restaurant.isOpen || cart.restaurant.approvalStatus !== "APPROVED") {
      throw new AppError("Restaurant is closed or unapproved", 400);
    }
    if (!address) throw new AppError("Valid delivery address is required", 400);
    if (!user) throw new AppError("User not found", 404);

    for (const ci of cart.items) {
      if (!ci.menuItem.isAvailable) {
        throw new AppError(`Item "${ci.menuItem.name}" is currently out of stock`, 400);
      }
    }

    const coupon = cart.couponCode
      ? await prisma.coupon.findUnique({ where: { code: cart.couponCode } })
      : null;

    if (coupon) {
      if (!coupon.isActive || (coupon.expiresAt && coupon.expiresAt < new Date())) {
        throw new AppError("Applied coupon has expired", 400);
      }
      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
        throw new AppError("Coupon usage limit reached", 400);
      }
      const userUses = await prisma.couponUsage.count({
        where: { couponId: coupon.id, userId: user.id },
      });
      if (userUses >= coupon.perUserLimit) {
        throw new AppError("You have already used this coupon max times", 400);
      }
    }

    const distanceKm = calculateDistanceKm(
      Number(cart.restaurant.lat),
      Number(cart.restaurant.lng),
      Number(address.lat),
      Number(address.lng),
    );

    const pricing = calculateOrderPricing({
      items: cart.items.map((ci) => ({
        unitPrice: Number(ci.menuItem.discountPrice ?? ci.menuItem.price),
        variantDelta: Number(ci.variantDelta),
        addonsTotal: Number(ci.addonsTotal),
        quantity: ci.quantity,
      })),
      coupon: coupon
        ? {
            code: coupon.code,
            type: coupon.type,
            value: Number(coupon.value),
            minOrder: Number(coupon.minOrder),
            maxDiscount: coupon.maxDiscount ? Number(coupon.maxDiscount) : null,
            isActive: coupon.isActive,
          }
        : null,
      requestedPoints: body.redeemPoints,
      availablePoints: user.rewardPoints,
      distanceKm,
      config: {
        deliveryFee: Number(config?.deliveryFee ?? 29), // Normal fee above 6 km
        under6KmFee: 15, // Flat ₹15 under 6 km
        platformFee: 0, // Zero hidden platform fee
        gstPercent: Number(config?.gstPercent ?? 5),
        commissionRate: 0, // Offline menu prices (0% markup)
        riderBaseEarning: Number(config?.riderBaseEarning ?? 30),
        loyaltyPointValue: Number(config?.loyaltyPointValue ?? 0.5),
      },
    });

    if (pricing.itemSubtotal < Number(cart.restaurant.minOrder)) {
      throw new AppError(`Minimum order value is ₹${cart.restaurant.minOrder}`, 400);
    }

    const isCod = body.paymentMethod === "COD";
    const initialStatus: OrderStatus = isCod ? "PLACED" : "PENDING_PAYMENT";
    const pickupOtp = generateNumericOtp(4);
    const deliveryOtp = generateNumericOtp(4);
    const orderNumber = generateOrderNumber();

    const created = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNumber,
          idempotencyKey,
          userId: user.id,
          restaurantId: cart.restaurant!.id,
          addressId: address.id,
          addressSnapshot: {
            label: address.label,
            addressLine: address.addressLine,
            landmark: address.landmark,
            area: address.area,
            city: address.city,
            pincode: address.pincode,
            lat: Number(address.lat),
            lng: Number(address.lng),
          },
          status: initialStatus,
          paymentMethod: body.paymentMethod as PaymentMethod,
          paymentStatus: PaymentStatus.PENDING,
          itemSubtotal: pricing.itemSubtotal,
          couponCode: pricing.couponDiscount > 0 || (coupon?.type === "FREE_DELIVERY") ? coupon?.code : null,
          couponDiscount: pricing.couponDiscount,
          loyaltyDiscount: pricing.loyaltyDiscount,
          deliveryFee: pricing.deliveryFee,
          platformFee: pricing.platformFee,
          taxAmount: pricing.taxAmount,
          totalAmount: pricing.totalAmount,
          commissionAmount: pricing.commissionAmount,
          restaurantPayable: pricing.restaurantPayable,
          riderEarning: pricing.riderEarning,
          cookingInstructions: body.cookingInstructions,
          deliveryNotes: body.deliveryNotes,
          scheduledFor: body.scheduledFor ? new Date(body.scheduledFor) : null,
          pickupOtp,
          deliveryOtp,
          groupOrderId: body.groupOrderId,
          items: {
            create: cart.items.map((ci) => {
              const unit = Number(ci.menuItem.discountPrice ?? ci.menuItem.price) + Number(ci.variantDelta) + Number(ci.addonsTotal);
              return {
                menuItemId: ci.menuItemId,
                nameSnapshot: ci.menuItem.name,
                variantName: ci.variantName,
                addonSnapshot: ci.addonSnapshot ?? Prisma.JsonNull,
                unitPrice: unit,
                quantity: ci.quantity,
                lineTotal: unit * ci.quantity,
                notes: ci.notes,
              };
            }),
          },
          history: {
            create: {
              status: initialStatus,
              note: isCod ? "Order placed (Cash on Delivery)" : "Awaiting online payment verification",
              actorId: user.id,
            },
          },
        },
        include: { items: true, restaurant: true },
      });

      if (coupon && (pricing.couponDiscount > 0 || coupon.type === "FREE_DELIVERY")) {
        await tx.couponUsage.create({
          data: { couponId: coupon.id, userId: user.id, orderId: order.id, discount: pricing.couponDiscount },
        });
        await tx.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
      }

      if (pricing.pointsUsed > 0) {
        await tx.user.update({
          where: { id: user.id },
          data: { rewardPoints: { decrement: pricing.pointsUsed } },
        });
        await tx.rewardTransaction.create({
          data: {
            userId: user.id,
            type: RewardTxType.CHECKOUT_DEBIT,
            points: -pricing.pointsUsed,
            note: `Redeemed on Order #${order.orderNumber}`,
            orderId: order.id,
          },
        });
      }

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { restaurantId: null, couponCode: null } });

      if (body.groupOrderId) {
        await tx.groupOrder.updateMany({ where: { id: body.groupOrderId }, data: { status: "ORDERED" } });
      }

      return order;
    });

    if (isCod) {
      emitRestaurantEvent(created.restaurantId, "order:new", created);
      emitAdminsEvent("order:new", created);
      await sendPushNotification({
        userId: created.restaurant.ownerId,
        title: "New Order Received!",
        body: `Order #${created.orderNumber} worth ₹${created.totalAmount}`,
        data: { orderId: created.id },
      });
    }

    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

router.get("/", async (req: AuthRequest, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.id },
      include: {
        restaurant: { select: { id: true, name: true, area: true, imageUrl: true } },
        items: true,
        assignment: { include: { partner: { include: { user: { select: { name: true, phone: true } } } } } },
        review: true,
        refunds: true,
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req: AuthRequest, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        restaurant: true,
        items: true,
        history: { orderBy: { createdAt: "asc" } },
        payments: true,
        refunds: true,
        assignment: {
          include: {
            partner: { include: { user: { select: { name: true, phone: true } } } },
          },
        },
        review: true,
      },
    });
    if (!order) throw new AppError("Order not found", 404);
    const allowed =
      req.user!.role === "ADMIN" ||
      req.user!.role === "STAFF" ||
      order.userId === req.user!.id ||
      order.restaurant.ownerId === req.user!.id ||
      order.assignment?.partner.userId === req.user!.id;
    if (!allowed) throw new AppError("Forbidden", 403);
    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
});

router.post("/:id/cancel", async (req: AuthRequest, res, next) => {
  try {
    const reason = z.string().max(200).default("Cancelled by customer").parse(req.body?.reason);
    const order = await prisma.order.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!order) throw new AppError("Order not found", 404);
    if (!["PENDING_PAYMENT", "PLACED"].includes(order.status)) {
      throw new AppError("Order cannot be cancelled after restaurant acceptance", 400);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const ord = await tx.order.update({
        where: { id: order.id },
        data: { status: "CANCELLED", cancelReason: reason },
      });
      await tx.orderStatusHistory.create({
        data: { orderId: order.id, status: "CANCELLED", note: reason, actorId: req.user!.id },
      });
      if (order.paymentStatus === "PAID") {
        await tx.refund.create({
          data: {
            orderId: order.id,
            amountPaise: Math.round(Number(order.totalAmount) * 100),
            reason,
            status: "REQUESTED",
          },
        });
      }
      return ord;
    });

    emitOrderEvent(order.id, "order:status", { orderId: order.id, status: "CANCELLED" });
    emitRestaurantEvent(order.restaurantId, "order:status", { orderId: order.id, status: "CANCELLED" });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.post("/:id/reorder", async (req: AuthRequest, res, next) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
      include: { items: true },
    });
    if (!order) throw new AppError("Order not found", 404);

    let cart = await prisma.cart.findUnique({ where: { userId: req.user!.id } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { userId: req.user!.id, restaurantId: order.restaurantId } });
    } else {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      await prisma.cart.update({ where: { id: cart.id }, data: { restaurantId: order.restaurantId, couponCode: null } });
    }

    for (const oi of order.items) {
      if (!oi.menuItemId) continue;
      const mi = await prisma.menuItem.findUnique({ where: { id: oi.menuItemId } });
      if (!mi || !mi.isAvailable) continue;
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          menuItemId: mi.id,
          variantName: oi.variantName,
          addonSnapshot: oi.addonSnapshot ?? Prisma.JsonNull,
          quantity: oi.quantity,
        },
      });
    }

    res.json({ success: true, message: "Items restored to cart" });
  } catch (err) {
    next(err);
  }
});

// GROUP ORDERING
router.post("/group", async (req: AuthRequest, res, next) => {
  try {
    const restaurantId = z.string().uuid().parse(req.body?.restaurantId);
    const group = await prisma.groupOrder.create({
      data: {
        inviteCode: generateCode("GRP", 5),
        hostUserId: req.user!.id,
        restaurantId,
        expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000),
        members: { create: { userId: req.user!.id } },
      },
      include: { restaurant: true, members: { include: { user: { select: { name: true } } } } },
    });
    res.status(201).json({ success: true, data: group });
  } catch (err) {
    next(err);
  }
});

router.get("/group/:code", async (req, res, next) => {
  try {
    const group = await prisma.groupOrder.findUnique({
      where: { inviteCode: req.params.code.toUpperCase() },
      include: { restaurant: true, members: { include: { user: { select: { name: true } } } } },
    });
    if (!group) throw new AppError("Group order not found", 404);
    res.json({ success: true, data: group });
  } catch (err) {
    next(err);
  }
});

router.post("/group/:code/join", async (req: AuthRequest, res, next) => {
  try {
    const group = await prisma.groupOrder.findUnique({ where: { inviteCode: req.params.code.toUpperCase() } });
    if (!group || group.status !== "OPEN") throw new AppError("Group order unavailable", 400);
    const member = await prisma.groupOrderMember.upsert({
      where: { groupOrderId_userId: { groupOrderId: group.id, userId: req.user!.id } },
      update: {},
      create: { groupOrderId: group.id, userId: req.user!.id },
    });
    res.json({ success: true, data: member });
  } catch (err) {
    next(err);
  }
});

export default router;
