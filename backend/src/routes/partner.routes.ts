import { Router } from "express";
import { z } from "zod";
import { CouponType } from "@prisma/client";
import { prisma } from "../config/prisma";
import { AuthRequest, requireAuth, requireRoles } from "../middleware/auth";
import { AppError } from "../middleware/error";
import { emitOrderEvent } from "../utils/socket";
import { sendPushNotification } from "../config/fcm";

const router = Router();
router.use(requireAuth, requireRoles("RESTAURANT_OWNER", "ADMIN"));

async function getOwnedRestaurant(userId: string, role: string, restaurantId?: string) {
  if (role === "ADMIN" && restaurantId) {
    const r = await prisma.restaurant.findUnique({ where: { id: restaurantId } });
    if (!r) throw new AppError("Restaurant not found", 404);
    return r;
  }
  const rest = await prisma.restaurant.findFirst({
    where: { ownerId: userId, ...(restaurantId ? { id: restaurantId } : {}) },
  });
  if (!rest) throw new AppError("No restaurant profile found for this account", 404);
  return rest;
}

router.get("/restaurant", async (req: AuthRequest, res, next) => {
  try {
    const rest = await prisma.restaurant.findFirst({
      where: { ownerId: req.user!.id },
      include: {
        menuCategories: { include: { items: { include: { variants: true, addons: true } } }, orderBy: { sortOrder: "asc" } },
        documents: true,
        coupons: true,
        settlements: { orderBy: { createdAt: "desc" } },
        reviews: { where: { isHidden: false }, include: { user: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      },
    });
    res.json({ success: true, data: rest });
  } catch (err) {
    next(err);
  }
});

router.post("/onboard", async (req: AuthRequest, res, next) => {
  try {
    const body = z
      .object({
        name: z.string().min(2).max(120),
        description: z.string().max(400).optional(),
        cuisines: z.array(z.string()).min(1),
        isPureVeg: z.boolean().default(false),
        address: z.string().min(5),
        area: z.string().min(2),
        city: z.string().default("Indore"),
        lat: z.number().default(22.7196),
        lng: z.number().default(75.8577),
        phone: z.string().min(10),
        fssaiNumber: z.string().min(8),
        openingTime: z.string().default("09:00"),
        closingTime: z.string().default("23:00"),
      })
      .parse(req.body);

    const slug = `${body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;
    const rest = await prisma.restaurant.create({
      data: { ...body, ownerId: req.user!.id, slug, approvalStatus: "PENDING" },
    });
    res.status(201).json({ success: true, data: rest });
  } catch (err) {
    next(err);
  }
});

router.patch("/restaurant", async (req: AuthRequest, res, next) => {
  try {
    const rest = await getOwnedRestaurant(req.user!.id, req.user!.role);
    const body = z
      .object({
        name: z.string().min(2).optional(),
        description: z.string().optional(),
        openingTime: z.string().optional(),
        closingTime: z.string().optional(),
        isOpen: z.boolean().optional(),
        prepTimeMins: z.number().int().min(5).max(90).optional(),
        imageUrl: z.string().optional(),
      })
      .parse(req.body);
    const updated = await prisma.restaurant.update({ where: { id: rest.id }, data: body });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.post("/categories", async (req: AuthRequest, res, next) => {
  try {
    const rest = await getOwnedRestaurant(req.user!.id, req.user!.role);
    const name = z.string().min(2).max(60).parse(req.body?.name);
    const cat = await prisma.menuCategory.create({ data: { restaurantId: rest.id, name } });
    res.status(201).json({ success: true, data: cat });
  } catch (err) {
    next(err);
  }
});

router.post("/items", async (req: AuthRequest, res, next) => {
  try {
    const rest = await getOwnedRestaurant(req.user!.id, req.user!.role);
    const body = z
      .object({
        categoryId: z.string().uuid(),
        name: z.string().min(2).max(120),
        description: z.string().max(400).optional(),
        price: z.number().positive(),
        discountPrice: z.number().positive().optional(),
        imageUrl: z.string().optional(),
        isVeg: z.boolean().default(true),
        isBestseller: z.boolean().default(false),
        variants: z.array(z.object({ name: z.string(), priceDelta: z.number() })).optional(),
        addons: z.array(z.object({ name: z.string(), price: z.number().min(0), isVeg: z.boolean().default(true) })).optional(),
      })
      .parse(req.body);

    const item = await prisma.menuItem.create({
      data: {
        restaurantId: rest.id,
        categoryId: body.categoryId,
        name: body.name,
        description: body.description,
        price: body.price,
        discountPrice: body.discountPrice,
        imageUrl: body.imageUrl,
        isVeg: body.isVeg,
        isBestseller: body.isBestseller,
        ...(body.variants?.length ? { variants: { create: body.variants } } : {}),
        ...(body.addons?.length ? { addons: { create: body.addons } } : {}),
      },
      include: { variants: true, addons: true },
    });
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
});

router.patch("/items/:id", async (req: AuthRequest, res, next) => {
  try {
    const rest = await getOwnedRestaurant(req.user!.id, req.user!.role);
    const existing = await prisma.menuItem.findFirst({ where: { id: req.params.id, restaurantId: rest.id } });
    if (!existing) throw new AppError("Item not found", 404);
    const body = z
      .object({
        name: z.string().min(2).optional(),
        description: z.string().optional(),
        price: z.number().positive().optional(),
        discountPrice: z.number().positive().nullable().optional(),
        isAvailable: z.boolean().optional(),
        isBestseller: z.boolean().optional(),
      })
      .parse(req.body);
    const updated = await prisma.menuItem.update({ where: { id: existing.id }, data: body });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete("/items/:id", async (req: AuthRequest, res, next) => {
  try {
    const rest = await getOwnedRestaurant(req.user!.id, req.user!.role);
    await prisma.menuItem.deleteMany({ where: { id: req.params.id, restaurantId: rest.id } });
    res.json({ success: true, message: "Item deleted" });
  } catch (err) {
    next(err);
  }
});

router.get("/orders", async (req: AuthRequest, res, next) => {
  try {
    const rest = await getOwnedRestaurant(req.user!.id, req.user!.role);
    const orders = await prisma.order.findMany({
      where: { restaurantId: rest.id, status: { not: "PENDING_PAYMENT" } },
      include: {
        items: true,
        user: { select: { name: true, phone: true } },
        assignment: { include: { partner: { include: { user: { select: { name: true } } } } } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
});

router.patch("/orders/:id/status", async (req: AuthRequest, res, next) => {
  try {
    const rest = await getOwnedRestaurant(req.user!.id, req.user!.role);
    const body = z
      .object({
        status: z.enum(["ACCEPTED", "PREPARING", "READY_FOR_PICKUP", "REJECTED"]),
        prepTimeMins: z.number().int().min(5).max(90).optional(),
        reason: z.string().max(200).optional(),
      })
      .parse(req.body);

    const order = await prisma.order.findFirst({ where: { id: req.params.id, restaurantId: rest.id } });
    if (!order) throw new AppError("Order not found", 404);

    const updated = await prisma.$transaction(async (tx) => {
      const ord = await tx.order.update({
        where: { id: order.id },
        data: {
          status: body.status,
          ...(body.prepTimeMins ? { prepTimeMins: body.prepTimeMins } : {}),
          ...(body.reason ? { cancelReason: body.reason } : {}),
        },
      });
      await tx.orderStatusHistory.create({
        data: { orderId: ord.id, status: body.status, note: body.reason, actorId: req.user!.id },
      });
      return ord;
    });

    emitOrderEvent(updated.id, "order:status", { orderId: updated.id, status: updated.status, prepTimeMins: updated.prepTimeMins });
    await sendPushNotification({
      userId: order.userId,
      title: `Order #${order.orderNumber} ${body.status.replace(/_/g, " ")}`,
      body: body.status === "READY_FOR_PICKUP" ? "Your food is ready for rider pickup!" : `Update from ${rest.name}`,
      data: { orderId: order.id },
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.get("/analytics", async (req: AuthRequest, res, next) => {
  try {
    const rest = await getOwnedRestaurant(req.user!.id, req.user!.role);
    const orders = await prisma.order.findMany({ where: { restaurantId: rest.id } });
    const delivered = orders.filter((o) => o.status === "DELIVERED");
    const grossSales = delivered.reduce((s, o) => s + Number(o.itemSubtotal), 0);
    const totalCommission = delivered.reduce((s, o) => s + Number(o.commissionAmount), 0);
    const netPayout = delivered.reduce((s, o) => s + Number(o.restaurantPayable), 0);

    res.json({
      success: true,
      data: {
        totalOrders: orders.length,
        deliveredOrders: delivered.length,
        activeOrders: orders.filter((o) => ["PLACED", "ACCEPTED", "PREPARING", "READY_FOR_PICKUP", "RIDER_ASSIGNED", "PICKED_UP"].includes(o.status)).length,
        grossSales,
        totalCommission,
        netPayout,
        commissionRate: Number(rest.commissionRate),
        avgRating: Number(rest.avgRating),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/coupons", async (req: AuthRequest, res, next) => {
  try {
    const rest = await getOwnedRestaurant(req.user!.id, req.user!.role);
    const body = z
      .object({
        code: z.string().min(3).max(20),
        title: z.string().min(2),
        type: z.enum(["FLAT", "PERCENT", "FREE_DELIVERY"]),
        value: z.number().min(0),
        minOrder: z.number().min(0).default(0),
      })
      .parse(req.body);
    const coupon = await prisma.coupon.create({
      data: {
        code: body.code.toUpperCase(),
        title: body.title,
        type: body.type as CouponType,
        value: body.value,
        minOrder: body.minOrder,
        restaurantId: rest.id,
      },
    });
    res.status(201).json({ success: true, data: coupon });
  } catch (err) {
    next(err);
  }
});

router.post("/reviews/:id/reply", async (req: AuthRequest, res, next) => {
  try {
    const rest = await getOwnedRestaurant(req.user!.id, req.user!.role);
    const reply = z.string().min(2).max(400).parse(req.body?.reply);
    const review = await prisma.review.findFirst({ where: { id: req.params.id, restaurantId: rest.id } });
    if (!review) throw new AppError("Review not found", 404);
    const updated = await prisma.review.update({ where: { id: review.id }, data: { partnerReply: reply } });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
