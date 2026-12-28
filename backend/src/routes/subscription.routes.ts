import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AuthRequest, requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/error";

const router = Router();

router.get("/plans", async (req, res, next) => {
  try {
    const duration = typeof req.query.duration === "string" ? req.query.duration.toUpperCase() : undefined;
    const plans = await prisma.mealPlan.findMany({
      where: {
        isActive: true,
        restaurant: { approvalStatus: "APPROVED" },
        ...(duration === "MONTHLY" || duration === "YEARLY" ? { duration: duration as any } : {}),
      },
      include: {
        restaurant: { select: { id: true, name: true, area: true, venueType: true, avgRating: true, isPureVeg: true } },
      },
      orderBy: { price: "asc" },
    });
    res.json({ success: true, data: plans });
  } catch (err) {
    next(err);
  }
});

router.use(requireAuth);

router.get("/mine", async (req: AuthRequest, res, next) => {
  try {
    const list = await prisma.mealSubscription.findMany({
      where: { userId: req.user!.id },
      include: {
        restaurant: { select: { id: true, name: true, area: true, venueType: true } },
        mealPlan: true,
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
});

router.post("/subscribe", async (req: AuthRequest, res, next) => {
  try {
    const mealPlanId = z.string().uuid().parse(req.body?.mealPlanId);
    const plan = await prisma.mealPlan.findUnique({ where: { id: mealPlanId } });
    if (!plan || !plan.isActive) throw new AppError("Meal plan unavailable", 404);

    const startDate = new Date();
    const endDate = new Date(
      startDate.getTime() + (plan.duration === "YEARLY" ? 365 : 30) * 86400000,
    );

    const sub = await prisma.mealSubscription.create({
      data: {
        userId: req.user!.id,
        restaurantId: plan.restaurantId,
        mealPlanId: plan.id,
        duration: plan.duration,
        mealSlot: plan.mealSlot,
        pricePaid: plan.price,
        totalMeals: plan.totalMeals,
        remainingMeals: plan.totalMeals,
        status: "ACTIVE",
        startDate,
        endDate,
      },
      include: { restaurant: { select: { name: true, area: true } }, mealPlan: true },
    });
    res.status(201).json({ success: true, data: sub });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/toggle-pause", async (req: AuthRequest, res, next) => {
  try {
    const sub = await prisma.mealSubscription.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!sub) throw new AppError("Subscription not found", 404);
    const nextStatus = sub.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    const updated = await prisma.mealSubscription.update({ where: { id: sub.id }, data: { status: nextStatus } });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
