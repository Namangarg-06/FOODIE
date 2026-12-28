import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AuthRequest, requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/error";
import { generateCode } from "../utils/otp";

const router = Router();
router.use(requireAuth);

router.post("/reviews", async (req: AuthRequest, res, next) => {
  try {
    const body = z
      .object({
        orderId: z.string().uuid(),
        restaurantRating: z.number().int().min(1).max(5),
        deliveryRating: z.number().int().min(1).max(5).optional(),
        comment: z.string().max(500).optional(),
      })
      .parse(req.body);

    const order = await prisma.order.findFirst({
      where: { id: body.orderId, userId: req.user!.id, status: "DELIVERED" },
    });
    if (!order) throw new AppError("Only delivered orders can be reviewed", 400);

    const review = await prisma.review.create({
      data: {
        orderId: order.id,
        userId: req.user!.id,
        restaurantId: order.restaurantId,
        restaurantRating: body.restaurantRating,
        deliveryRating: body.deliveryRating,
        comment: body.comment,
      },
    });

    const agg = await prisma.review.aggregate({
      where: { restaurantId: order.restaurantId, isHidden: false },
      _avg: { restaurantRating: true },
      _count: true,
    });
    await prisma.restaurant.update({
      where: { id: order.restaurantId },
      data: { avgRating: agg._avg.restaurantRating ?? 0, ratingCount: agg._count },
    });

    res.status(201).json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
});

router.get("/wallet", async (req: AuthRequest, res, next) => {
  try {
    const [user, txs] = await Promise.all([
      prisma.user.findUnique({ where: { id: req.user!.id }, select: { rewardPoints: true, referralCode: true } }),
      prisma.rewardTransaction.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" } }),
    ]);
    res.json({ success: true, data: { balancePoints: user?.rewardPoints ?? 0, referralCode: user?.referralCode, transactions: txs } });
  } catch (err) {
    next(err);
  }
});

router.get("/notifications", async (req: AuthRequest, res, next) => {
  try {
    const list = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
});

router.post("/notifications/read-all", async (req: AuthRequest, res, next) => {
  try {
    await prisma.notification.updateMany({ where: { userId: req.user!.id, isRead: false }, data: { isRead: true } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.post("/device-token", async (req: AuthRequest, res, next) => {
  try {
    const body = z.object({ token: z.string().min(10), platform: z.string().default("ANDROID") }).parse(req.body);
    await prisma.deviceToken.upsert({
      where: { token: body.token },
      update: { userId: req.user!.id, platform: body.platform },
      create: { userId: req.user!.id, token: body.token, platform: body.platform },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get("/tickets", async (req: AuthRequest, res, next) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      where: { userId: req.user!.id },
      include: { messages: { where: { isInternal: false }, orderBy: { createdAt: "asc" } } },
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, data: tickets });
  } catch (err) {
    next(err);
  }
});

router.post("/tickets", async (req: AuthRequest, res, next) => {
  try {
    const body = z
      .object({
        orderId: z.string().uuid().optional(),
        category: z.string().min(2),
        subject: z.string().min(3).max(120),
        message: z.string().min(5).max(1000),
      })
      .parse(req.body);

    const ticket = await prisma.supportTicket.create({
      data: {
        ticketNo: generateCode("TKT", 6),
        userId: req.user!.id,
        orderId: body.orderId,
        category: body.category,
        subject: body.subject,
        messages: { create: { senderId: req.user!.id, body: body.message } },
      },
      include: { messages: true },
    });
    res.status(201).json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
});

export default router;
