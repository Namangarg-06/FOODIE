import { Router } from "express";
import { z } from "zod";
import { ApprovalStatus, CouponType, TicketStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { AuthRequest, requireAuth, requireRoles } from "../middleware/auth";
import { AppError } from "../middleware/error";
import { emitOrderEvent } from "../utils/socket";

const router = Router();
router.use(requireAuth, requireRoles("ADMIN", "STAFF"));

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

router.patch("/config", async (req: AuthRequest, res, next) => {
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

router.patch("/restaurants/:id/approval", async (req: AuthRequest, res, next) => {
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

router.patch("/riders/:id/approval", async (req: AuthRequest, res, next) => {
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

router.post("/refunds/:id/approve", async (req: AuthRequest, res, next) => {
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
    res.json({ success: true, data: await prisma.city.findMany({ include: { zones: true } }) });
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
    res.json({ success: true, data: await prisma.settlement.findMany({ include: { restaurant: { select: { name: true } } }, orderBy: { createdAt: "desc" } }) });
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

export default router;
