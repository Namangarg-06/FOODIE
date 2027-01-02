import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AuthRequest, requireAuth } from "../middleware/auth";
import { AppError } from "../middleware/error";
import { calculateDistanceKm, calculateOrderPricing } from "../utils/pricing";

const router = Router();
router.use(requireAuth);

async function buildCartResponse(userId: string, addressId?: string) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      restaurant: true,
      items: { include: { menuItem: true } },
    },
  });
  if (!cart || cart.items.length === 0) {
    return { cart: null, pricing: null };
  }
  const [config, coupon, user, address] = await Promise.all([
    prisma.platformConfig.findUnique({ where: { id: "default" } }),
    cart.couponCode ? prisma.coupon.findUnique({ where: { code: cart.couponCode } }) : Promise.resolve(null),
    prisma.user.findUnique({ where: { id: userId }, select: { rewardPoints: true } }),
    addressId
      ? prisma.address.findFirst({ where: { id: addressId, userId } })
      : prisma.address.findFirst({ where: { userId }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] }),
  ]);

  const distanceKm =
    cart.restaurant && address
      ? calculateDistanceKm(
          Number(cart.restaurant.lat),
          Number(cart.restaurant.lng),
          Number(address.lat),
          Number(address.lng),
        )
      : null;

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
    availablePoints: user?.rewardPoints || 0,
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

  return { cart, pricing };
}

router.get("/", async (req: AuthRequest, res, next) => {
  try {
    const addressId = typeof req.query.addressId === "string" ? req.query.addressId : undefined;
    const data = await buildCartResponse(req.user!.id, addressId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

const addItemSchema = z.object({
  menuItemId: z.string().uuid(),
  quantity: z.number().int().min(1).max(20).default(1),
  variantId: z.string().uuid().optional(),
  addonIds: z.array(z.string().uuid()).optional(),
  notes: z.string().max(180).optional(),
  replaceExisting: z.boolean().default(false),
});

router.post("/items", async (req: AuthRequest, res, next) => {
  try {
    const body = addItemSchema.parse(req.body);
    const item = await prisma.menuItem.findUnique({
      where: { id: body.menuItemId },
      include: { restaurant: true, variants: true, addons: true },
    });
    if (!item || !item.isAvailable) throw new AppError("Menu item unavailable", 400);
    if (!item.restaurant.isOpen || item.restaurant.approvalStatus !== "APPROVED") {
      throw new AppError("Restaurant is currently closed", 400);
    }

    let cart = await prisma.cart.findUnique({
      where: { userId: req.user!.id },
      include: { items: true },
    });
    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: req.user!.id, restaurantId: item.restaurantId },
        include: { items: true },
      });
    } else if (cart.restaurantId && cart.restaurantId !== item.restaurantId) {
      if (!body.replaceExisting) {
        res.status(409).json({
          success: false,
          code: "DIFFERENT_RESTAURANT",
          message: "Your cart has items from another restaurant. Pass replaceExisting=true to replace.",
        });
        return;
      }
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      await prisma.cart.update({
        where: { id: cart.id },
        data: { restaurantId: item.restaurantId, couponCode: null },
      });
    } else if (!cart.restaurantId) {
      await prisma.cart.update({ where: { id: cart.id }, data: { restaurantId: item.restaurantId } });
    }

    const variant = body.variantId ? item.variants.find((v) => v.id === body.variantId) : undefined;
    const selectedAddons = body.addonIds
      ? item.addons.filter((a) => body.addonIds!.includes(a.id) && a.isAvailable)
      : [];
    const addonsTotal = selectedAddons.reduce((s, a) => s + Number(a.price), 0);

    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        menuItemId: item.id,
        variantName: variant?.name,
        variantDelta: variant ? Number(variant.priceDelta) : 0,
        addonSnapshot: selectedAddons.map((a) => ({ id: a.id, name: a.name, price: Number(a.price) })),
        addonsTotal,
        quantity: body.quantity,
        notes: body.notes,
      },
    });

    const data = await buildCartResponse(req.user!.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.patch("/items/:id", async (req: AuthRequest, res, next) => {
  try {
    const qty = z.number().int().min(0).max(20).parse(req.body?.quantity);
    const cart = await prisma.cart.findUnique({ where: { userId: req.user!.id } });
    if (!cart) throw new AppError("Cart not found", 404);
    if (qty === 0) {
      await prisma.cartItem.deleteMany({ where: { id: req.params.id, cartId: cart.id } });
    } else {
      await prisma.cartItem.updateMany({ where: { id: req.params.id, cartId: cart.id }, data: { quantity: qty } });
    }
    const data = await buildCartResponse(req.user!.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.post("/coupon", async (req: AuthRequest, res, next) => {
  try {
    const code = z.string().trim().toUpperCase().parse(req.body?.code || "");
    const cart = await prisma.cart.findUnique({ where: { userId: req.user!.id } });
    if (!cart) throw new AppError("Cart is empty", 400);
    if (!code) {
      await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
    } else {
      const coupon = await prisma.coupon.findUnique({ where: { code } });
      if (!coupon || !coupon.isActive) throw new AppError("Invalid or inactive coupon", 400);
      await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: code } });
    }
    const data = await buildCartResponse(req.user!.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.delete("/", async (req: AuthRequest, res, next) => {
  try {
    const cart = await prisma.cart.findUnique({ where: { userId: req.user!.id } });
    if (cart) {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      await prisma.cart.update({ where: { id: cart.id }, data: { restaurantId: null, couponCode: null } });
    }
    res.json({ success: true, message: "Cart cleared" });
  } catch (err) {
    next(err);
  }
});

export default router;
