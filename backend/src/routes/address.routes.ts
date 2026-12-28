import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AuthRequest, requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/error";

const router = Router();
router.use(requireAuth);

const addressSchema = z.object({
  label: z.string().min(1).max(30).default("Home"),
  addressLine: z.string().min(5).max(200),
  landmark: z.string().max(100).optional(),
  area: z.string().min(2).max(80),
  city: z.string().default("Indore"),
  pincode: z.string().max(10).optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  instructions: z.string().max(200).optional(),
  isDefault: z.boolean().optional(),
});

router.get("/", async (req: AuthRequest, res, next) => {
  try {
    const list = await prisma.address.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req: AuthRequest, res, next) => {
  try {
    const body = addressSchema.parse(req.body);
    if (body.isDefault) {
      await prisma.address.updateMany({ where: { userId: req.user!.id }, data: { isDefault: false } });
    }
    const created = await prisma.address.create({
      data: { ...body, userId: req.user!.id },
    });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

router.put("/:id", async (req: AuthRequest, res, next) => {
  try {
    const existing = await prisma.address.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!existing) throw new AppError("Address not found", 404);
    const body = addressSchema.partial().parse(req.body);
    if (body.isDefault) {
      await prisma.address.updateMany({ where: { userId: req.user!.id }, data: { isDefault: false } });
    }
    const updated = await prisma.address.update({ where: { id: existing.id }, data: body });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req: AuthRequest, res, next) => {
  try {
    await prisma.address.deleteMany({ where: { id: req.params.id, userId: req.user!.id } });
    res.json({ success: true, message: "Address deleted" });
  } catch (err) {
    next(err);
  }
});

export default router;
