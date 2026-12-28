import { Router } from "express";
import { z } from "zod";
import { ApprovalStatus, CouponType, TicketStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { createRouteTransfer } from "../config/razorpay";
import { AuthRequest, requireAuth, requireRoles } from "../middleware/auth";
import { AppError } from "../middleware/error";
import { emitOrderEvent } from "../utils/socket";

const router = Router();
router.use(requireAuth, requireRoles("ADMIN", "STAFF"));
// Critical platform, KYC, pricing, city & payout controls are strictly restricted to the Owner (ADMIN).
const ownerOnly = requireRoles("ADMIN");

router.get("/dashboard", async (_req, res, next) => {
  try {
    const [customers, restaurants, riders, orders, openTickets, fraudFlags, config] = await Promise.all([
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.restaurant.count(),
      prisma.deliveryPartner.count(),
      prisma.order.findMany({ select: { status: true, totalAmount: true, commissionAmount: true, platformFee: true, restaurantPayable: true, riderEarning: true } }),
      prisma.supportTicket.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
      prisma.fraudFlag.count({ where: { status: "OPEN" } }),
      prisma.platformConfig.findUnique({ where: { id: "default" } }),
    ]);
    const delivered = orders.filter((o) => o.status === "DELIVERED");
    const gov = delivered.reduce((s, o) => s + Number(o.totalAmount), 0);
    const revenue = delivered.reduce((s, o) => s + Number(o.commissionAmount) + Number(o.platformFee), 0);

    res.json({
      success: true,
      data: {
        customers,
        restaurants,
        riders,
        totalOrders: orders.length,
        deliveredOrders: delivered.length,
        activeOrders: orders.filter((o) => ["PLACED", "ACCEPTED", "PREPARING", "READY_FOR_PICKUP", "RIDER_ASSIGNED", "OUT_FOR_DELIVERY"].includes(o.status)).length,
        gov,
        platformRevenue: revenue,
        openTickets,
        fraudFlags,
        config,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch("/config", ownerOnly, async (req: AuthRequest, res, next) => {
  try {
    const body = z
      .object({
        ordersEnabled: z.boolean().optional(),
        bannerMessage: z.string().optional(),
        defaultCommission: z.number().min(0).max(50).optional(),
        deliveryFee: z.number().min(0).optional(),
        platformFee: z.number().min(0).optional(),
        gstPercent: z.number().min(0).max(28).optional(),
        riderBaseEarning: z.number().min(0).optional(),
      })
      .parse(req.body);
    const updated = await prisma.platformConfig.upsert({
      where: { id: "default" },
      update: body,
      create: { id: "default", ...body },
    });
    await prisma.auditLog.create({ data: { actorId: req.user!.id, action: "UPDATE_CONFIG", entity: "platform_config", metaJson: body } });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.get("/users", async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, rewardPoints: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
});

router.patch("/users/:id/status", ownerOnly, async (req: AuthRequest, res, next) => {
  try {
    const body = z.object({ isActive: z.boolean() }).parse(req.body);
    if (req.params.id === req.user!.id) {
      throw new AppError("You cannot suspend your own owner account", 400);
    }
    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: body.isActive },
      select: { id: true, name: true, role: true, isActive: true },
    });
    if (!body.isActive) {
      await prisma.refreshToken.updateMany({ where: { userId: updated.id }, data: { revoked: true } });
    }
    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: body.isActive ? "USER_UNBLOCKED" : "USER_BLOCKED",
        entity: "user",
        entityId: updated.id,
      },
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.get("/restaurants", async (_req, res, next) => {
  try {
    const list = await prisma.restaurant.findMany({
      include: { owner: { select: { name: true, phone: true, email: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
});

router.patch("/restaurants/:id/approval", ownerOnly, async (req: AuthRequest, res, next) => {
  try {
    const status = z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"]).parse(req.body?.status);
    const updated = await prisma.restaurant.update({ where: { id: req.params.id }, data: { approvalStatus: status as ApprovalStatus } });
    await prisma.auditLog.create({ data: { actorId: req.user!.id, action: `RESTAURANT_${status}`, entity: "restaurant", entityId: updated.id } });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.get("/riders", async (_req, res, next) => {
  try {
    const list = await prisma.deliveryPartner.findMany({
      include: { user: { select: { name: true, phone: true, email: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
});

router.patch("/riders/:id/approval", ownerOnly, async (req: AuthRequest, res, next) => {
  try {
    const status = z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"]).parse(req.body?.status);
    const updated = await prisma.deliveryPartner.update({ where: { id: req.params.id }, data: { approvalStatus: status as ApprovalStatus } });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.get("/orders", async (_req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        user: { select: { name: true, phone: true } },
        restaurant: { select: { name: true, area: true } },
        assignment: { include: { partner: { include: { user: { select: { name: true } } } } } },
        refunds: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
});

router.post("/orders/:id/assign-rider", async (req: AuthRequest, res, next) => {
  try {
    const partnerId = z.string().uuid().parse(req.body?.partnerId);
    const order = await prisma.order.findUnique({ where: { id: req.params.id } });
    if (!order) throw new AppError("Order not found", 404);
    const assignment = await prisma.deliveryAssignment.upsert({
      where: { orderId: order.id },
      update: { partnerId, status: "ASSIGNED" },
      create: { orderId: order.id, partnerId, status: "ASSIGNED", payout: order.riderEarning },
    });
    await prisma.order.update({ where: { id: order.id }, data: { status: "RIDER_ASSIGNED" } });
    emitOrderEvent(order.id, "order:status", { orderId: order.id, status: "RIDER_ASSIGNED" });
    res.json({ success: true, data: assignment });
  } catch (err) {
    next(err);
  }
});

router.post("/refunds/:id/approve", ownerOnly, async (req: AuthRequest, res, next) => {
  try {
    const refund = await prisma.refund.update({
      where: { id: req.params.id },
      data: { status: "INITIATED", processedById: req.user!.id },
    });
    res.json({ success: true, data: refund });
  } catch (err) {
    next(err);
  }
});

router.get("/coupons", async (_req, res, next) => {
  try {
    res.json({ success: true, data: await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }) });
  } catch (err) {
    next(err);
  }
});

router.post("/coupons", async (req, res, next) => {
  try {
    const body = z
      .object({
        code: z.string().min(3).max(20),
        title: z.string().min(2),
        description: z.string().optional(),
        type: z.enum(["FLAT", "PERCENT", "FREE_DELIVERY"]),
        value: z.number().min(0),
        minOrder: z.number().min(0).default(0),
        maxDiscount: z.number().optional(),
      })
      .parse(req.body);
    const coupon = await prisma.coupon.create({
      data: { ...body, code: body.code.toUpperCase(), type: body.type as CouponType },
    });
    res.status(201).json({ success: true, data: coupon });
  } catch (err) {
    next(err);
  }
});

router.patch("/coupons/:id", async (req, res, next) => {
  try {
    const isActive = z.boolean().parse(req.body?.isActive);
    res.json({ success: true, data: await prisma.coupon.update({ where: { id: req.params.id }, data: { isActive } }) });
  } catch (err) {
    next(err);
  }
});

router.get("/banners", async (_req, res, next) => {
  try {
    res.json({ success: true, data: await prisma.banner.findMany({ orderBy: { sortOrder: "asc" } }) });
  } catch (err) {
    next(err);
  }
});

router.post("/banners", async (req, res, next) => {
  try {
    const body = z.object({ title: z.string().min(2), subtitle: z.string().optional(), couponCode: z.string().optional(), imageUrl: z.string().optional() }).parse(req.body);
    res.status(201).json({ success: true, data: await prisma.banner.create({ data: body }) });
  } catch (err) {
    next(err);
  }
});

router.get("/categories", async (_req, res, next) => {
  try {
    res.json({ success: true, data: await prisma.foodCategory.findMany({ orderBy: { sortOrder: "asc" } }) });
  } catch (err) {
    next(err);
  }
});

router.post("/categories", async (req, res, next) => {
  try {
    const body = z.object({ name: z.string().min(2), emoji: z.string().default("🍽️"), imageUrl: z.string().optional() }).parse(req.body);
    const slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    res.status(201).json({ success: true, data: await prisma.foodCategory.create({ data: { ...body, slug } }) });
  } catch (err) {
    next(err);
  }
});

router.get("/cities", async (_req, res, next) => {
  try {
    res.json({
      success: true,
      data: await prisma.city.findMany({
        include: { zones: { orderBy: { name: "asc" } } },
        orderBy: { name: "asc" },
      }),
    });
  } catch (err) {
    next(err);
  }
});

router.post("/cities", ownerOnly, async (req: AuthRequest, res, next) => {
  try {
    const body = z.object({ name: z.string().trim().min(2), state: z.string().trim().min(2) }).parse(req.body);
    const city = await prisma.city.upsert({
      where: { name: body.name },
      update: { state: body.state, isActive: true },
      create: { name: body.name, state: body.state, isActive: true },
    });
    await prisma.auditLog.create({
      data: { actorId: req.user!.id, action: "UPSERT_CITY", entity: "city", entityId: city.id, metaJson: body },
    });
    res.status(201).json({ success: true, data: city });
  } catch (err) {
    next(err);
  }
});

router.patch("/cities/:id", ownerOnly, async (req: AuthRequest, res, next) => {
  try {
    const body = z.object({ isActive: z.boolean() }).parse(req.body);
    const city = await prisma.city.update({ where: { id: req.params.id }, data: { isActive: body.isActive } });
    await prisma.auditLog.create({
      data: { actorId: req.user!.id, action: "TOGGLE_CITY", entity: "city", entityId: city.id, metaJson: body },
    });
    res.json({ success: true, data: city });
  } catch (err) {
    next(err);
  }
});

router.post("/zones", ownerOnly, async (req: AuthRequest, res, next) => {
  try {
    const body = z
      .object({
        cityId: z.string().uuid(),
        name: z.string().trim().min(2),
        pincode: z.string().trim().optional(),
        centerLat: z.number().default(20.5937),
        centerLng: z.number().default(78.9629),
        radiusKm: z.number().min(1).max(50).default(6),
        deliveryFee: z.number().min(0).default(29),
        minOrder: z.number().min(0).default(99),
      })
      .parse(req.body);
    const zone = await prisma.deliveryZone.upsert({
      where: { cityId_name: { cityId: body.cityId, name: body.name } },
      update: {
        pincode: body.pincode,
        radiusKm: body.radiusKm,
        deliveryFee: body.deliveryFee,
        minOrder: body.minOrder,
        isActive: true,
      },
      create: { ...body, isActive: true },
    });
    await prisma.auditLog.create({
      data: { actorId: req.user!.id, action: "UPSERT_ZONE", entity: "delivery_zone", entityId: zone.id, metaJson: body },
    });
    res.status(201).json({ success: true, data: zone });
  } catch (err) {
    next(err);
  }
});

router.patch("/zones/:id", ownerOnly, async (req: AuthRequest, res, next) => {
  try {
    const body = z
      .object({
        isActive: z.boolean().optional(),
        deliveryFee: z.number().min(0).optional(),
        minOrder: z.number().min(0).optional(),
        radiusKm: z.number().min(1).max(50).optional(),
      })
      .parse(req.body);
    const zone = await prisma.deliveryZone.update({ where: { id: req.params.id }, data: body });
    await prisma.auditLog.create({
      data: { actorId: req.user!.id, action: "UPDATE_ZONE", entity: "delivery_zone", entityId: zone.id, metaJson: body },
    });
    res.json({ success: true, data: zone });
  } catch (err) {
    next(err);
  }
});

router.get("/tickets", async (_req, res, next) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      include: { user: { select: { name: true, phone: true } }, messages: { orderBy: { createdAt: "asc" } } },
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, data: tickets });
  } catch (err) {
    next(err);
  }
});

router.post("/tickets/:id/reply", async (req: AuthRequest, res, next) => {
  try {
    const body = z
      .object({
        message: z.string().min(2),
        status: z.enum(["OPEN", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED"]).optional(),
        isInternal: z.boolean().default(false),
      })
      .parse(req.body);
    await prisma.supportMessage.create({
      data: { ticketId: req.params.id, senderId: req.user!.id, body: body.message, isInternal: body.isInternal },
    });
    if (body.status) {
      await prisma.supportTicket.update({ where: { id: req.params.id }, data: { status: body.status as TicketStatus } });
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get("/settlements", async (_req, res, next) => {
  try {
    res.json({
      success: true,
      data: await prisma.settlement.findMany({
        include: {
          restaurant: {
            select: {
              id: true,
              name: true,
              razorpayAccountId: true,
              payoutBankLast4: true,
              payoutIfsc: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
    });
  } catch (err) {
    next(err);
  }
});

router.patch("/restaurants/:id/payout-account", ownerOnly, async (req: AuthRequest, res, next) => {
  try {
    const body = z
      .object({
        razorpayAccountId: z.string().trim().optional(),
        payoutBankLast4: z.string().trim().max(4).optional(),
        payoutIfsc: z.string().trim().max(15).optional(),
      })
      .parse(req.body);
    const updated = await prisma.restaurant.update({
      where: { id: req.params.id },
      data: {
        razorpayAccountId: body.razorpayAccountId || null,
        payoutBankLast4: body.payoutBankLast4 || null,
        payoutIfsc: body.payoutIfsc ? body.payoutIfsc.toUpperCase() : null,
      },
    });
    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: "UPDATE_PAYOUT_ACCOUNT",
        entity: "restaurant",
        entityId: updated.id,
      },
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.post("/settlements/generate", ownerOnly, async (req: AuthRequest, res, next) => {
  try {
    const restaurants = await prisma.restaurant.findMany({
      where: { approvalStatus: "APPROVED" },
      select: { id: true, name: true },
    });
    const created: any[] = [];
    const now = new Date();

    for (const rest of restaurants) {
      const lastBatch = await prisma.settlement.findFirst({
        where: { restaurantId: rest.id },
        orderBy: { periodEnd: "desc" },
      });
      const periodStart = lastBatch ? lastBatch.periodEnd : new Date("2020-01-01T00:00:00Z");
      const orders = await prisma.order.findMany({
        where: {
          restaurantId: rest.id,
          status: "DELIVERED",
          updatedAt: { gt: periodStart, lte: now },
        },
      });
      if (orders.length === 0) continue;

      const grossSales = orders.reduce((s, o) => s + Number(o.itemSubtotal), 0);
      const commission = orders.reduce((s, o) => s + Number(o.commissionAmount), 0);
      const netPayable = orders.reduce((s, o) => s + Number(o.restaurantPayable), 0);
      if (netPayable <= 0) continue;

      const batch = await prisma.settlement.create({
        data: {
          restaurantId: rest.id,
          periodStart,
          periodEnd: now,
          grossSales: Math.round(grossSales * 100) / 100,
          commission: Math.round(commission * 100) / 100,
          netPayable: Math.round(netPayable * 100) / 100,
          status: "PENDING",
          payoutMode: "MANUAL",
        },
        include: { restaurant: { select: { name: true, razorpayAccountId: true } } },
      });
      created.push(batch);
    }

    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: "GENERATE_SETTLEMENTS",
        entity: "settlement",
        metaJson: { batchesCreated: created.length },
      },
    });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

router.post("/settlements/:id/payout", ownerOnly, async (req: AuthRequest, res, next) => {
  try {
    const body = z
      .object({
        mode: z.enum(["RAZORPAY_ROUTE", "MANUAL"]).default("RAZORPAY_ROUTE"),
        referenceId: z.string().trim().optional(),
      })
      .parse(req.body);

    const settlement = await prisma.settlement.findUnique({
      where: { id: req.params.id },
      include: { restaurant: true },
    });
    if (!settlement) throw new AppError("Settlement batch not found", 404);
    if (settlement.status === "PAID") throw new AppError("Settlement is already marked PAID", 400);

    if (body.mode === "MANUAL") {
      if (!body.referenceId) {
        throw new AppError("Provide bank UTR / reference ID to mark manual payout PAID", 400);
      }
      const paid = await prisma.settlement.update({
        where: { id: settlement.id },
        data: {
          status: "PAID",
          payoutMode: "MANUAL",
          referenceId: body.referenceId,
          settledAt: new Date(),
        },
      });
      await prisma.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: "SETTLEMENT_MANUAL_PAID",
          entity: "settlement",
          entityId: paid.id,
          metaJson: { referenceId: body.referenceId },
        },
      });
      res.json({ success: true, data: paid, message: "Manual bank payout recorded as PAID." });
      return;
    }

    if (!settlement.restaurant.razorpayAccountId) {
      throw new AppError(
        "Link a verified Razorpay Route account ID (acc_...) to this restaurant first, or record a manual bank UTR.",
        400,
      );
    }

    const transfer = await createRouteTransfer({
      accountId: settlement.restaurant.razorpayAccountId,
      amountPaise: Math.round(Number(settlement.netPayable) * 100),
      settlementId: settlement.id,
      notes: { restaurantName: settlement.restaurant.name },
    });

    if (transfer.mode === "MANUAL_SANDBOX") {
      res.json({ success: true, data: settlement, sandbox: true, message: transfer.message });
      return;
    }

    const updated = await prisma.settlement.update({
      where: { id: settlement.id },
      data: {
        status: "PROCESSING",
        payoutMode: "RAZORPAY_ROUTE",
        razorpayTransferId: transfer.transferId,
      },
    });
    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: "SETTLEMENT_ROUTE_INITIATED",
        entity: "settlement",
        entityId: updated.id,
        metaJson: { transferId: transfer.transferId },
      },
    });
    res.json({ success: true, data: updated, message: transfer.message });
  } catch (err) {
    next(err);
  }
});

router.get("/fraud-flags", async (_req, res, next) => {
  try {
    res.json({ success: true, data: await prisma.fraudFlag.findMany({ orderBy: { createdAt: "desc" } }) });
  } catch (err) {
    next(err);
  }
});

router.get("/audit-logs", async (_req, res, next) => {
  try {
    res.json({ success: true, data: await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 }) });
  } catch (err) {
    next(err);
  }
});

router.get("/reports", async (_req, res, next) => {
  try {
    const [orders, restaurants, subs] = await Promise.all([
      prisma.order.findMany({ include: { restaurant: { select: { name: true, area: true, venueType: true } } } }),
      prisma.restaurant.findMany({ select: { id: true, name: true, area: true, venueType: true, approvalStatus: true, avgRating: true } }),
      prisma.mealSubscription.findMany({ select: { duration: true, pricePaid: true, status: true } }),
    ]);

    const delivered = orders.filter((o) => o.status === "DELIVERED");
    const cancelled = orders.filter((o) => o.status === "CANCELLED" || o.status === "REJECTED" || o.status === "FAILED_DELIVERY");

    const byVenueMap: Record<string, { count: number; revenue: number }> = {};
    const byAreaMap: Record<string, { orders: number; gov: number }> = {};
    const byRestMap: Record<string, { name: string; area: string; orders: number; sales: number; commission: number }> = {};

    for (const r of restaurants) {
      byVenueMap[r.venueType] = byVenueMap[r.venueType] || { count: 0, revenue: 0 };
      byVenueMap[r.venueType].count += 1;
    }

    for (const o of delivered) {
      const vt = o.restaurant.venueType;
      byVenueMap[vt] = byVenueMap[vt] || { count: 0, revenue: 0 };
      byVenueMap[vt].revenue += Number(o.commissionAmount) + Number(o.platformFee);

      const ar = o.restaurant.area || "Indore";
      byAreaMap[ar] = byAreaMap[ar] || { orders: 0, gov: 0 };
      byAreaMap[ar].orders += 1;
      byAreaMap[ar].gov += Number(o.totalAmount);

      byRestMap[o.restaurantId] = byRestMap[o.restaurantId] || {
        name: o.restaurant.name,
        area: ar,
        orders: 0,
        sales: 0,
        commission: 0,
      };
      byRestMap[o.restaurantId].orders += 1;
      byRestMap[o.restaurantId].sales += Number(o.itemSubtotal);
      byRestMap[o.restaurantId].commission += Number(o.commissionAmount);
    }

    res.json({
      success: true,
      data: {
        totals: {
          allOrders: orders.length,
          deliveredOrders: delivered.length,
          cancelledOrders: cancelled.length,
          gov: delivered.reduce((s, o) => s + Number(o.totalAmount), 0),
          totalCommission: delivered.reduce((s, o) => s + Number(o.commissionAmount), 0),
          totalPlatformFee: delivered.reduce((s, o) => s + Number(o.platformFee), 0),
          totalGst: delivered.reduce((s, o) => s + Number(o.taxAmount), 0),
          totalRiderPayout: delivered.reduce((s, o) => s + Number(o.riderEarning), 0),
          totalRestPayable: delivered.reduce((s, o) => s + Number(o.restaurantPayable), 0),
          avgOrderValue: delivered.length ? delivered.reduce((s, o) => s + Number(o.totalAmount), 0) / delivered.length : 0,
        },
        subscriptions: {
          total: subs.length,
          active: subs.filter((s) => s.status === "ACTIVE").length,
          monthlyCount: subs.filter((s) => s.duration === "MONTHLY").length,
          yearlyCount: subs.filter((s) => s.duration === "YEARLY").length,
          totalSubscriptionValue: subs.reduce((s, x) => s + Number(x.pricePaid), 0),
        },
        byVenue: Object.entries(byVenueMap).map(([venueType, v]) => ({ venueType, ...v })),
        byArea: Object.entries(byAreaMap).map(([area, v]) => ({ area, ...v })),
        topRestaurants: Object.values(byRestMap).sort((a, b) => b.sales - a.sales).slice(0, 10),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
