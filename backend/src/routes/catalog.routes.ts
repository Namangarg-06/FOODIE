import { Router } from "express";
import { prisma } from "../config/prisma";
import { AppError } from "../middleware/error";
import { AuthRequest, requireAuth } from "../middleware/auth";

const router = Router();

router.get("/home", async (req, res, next) => {
  try {
    const area = typeof req.query.area === "string" ? req.query.area : undefined;
    const [config, categories, banners, restaurants, popularDishes, coupons, cities] = await Promise.all([
      prisma.platformConfig.findUnique({ where: { id: "default" } }),
      prisma.foodCategory.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
      prisma.banner.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
      prisma.restaurant.findMany({
        where: {
          approvalStatus: "APPROVED",
          ...(area && area !== "ALL" ? { area: { equals: area, mode: "insensitive" } } : {}),
        },
        include: {
          mealPlans: { where: { isActive: true }, orderBy: { price: "asc" } },
          menuItems: {
            where: { isAvailable: true },
            select: {
              id: true,
              name: true,
              description: true,
              price: true,
              discountPrice: true,
              isVeg: true,
              isBestseller: true,
            },
            take: 6,
          },
        },
        orderBy: [{ isOpen: "desc" }, { avgRating: "desc" }],
        take: 40,
      }),
      prisma.menuItem.findMany({
        where: { isAvailable: true, restaurant: { approvalStatus: "APPROVED", isOpen: true } },
        include: { restaurant: { select: { id: true, name: true, area: true, prepTimeMins: true } } },
        orderBy: [{ isBestseller: "desc" }, { orderCount: "desc" }],
        take: 10,
      }),
      prisma.coupon.findMany({
        where: { isActive: true, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.city.findMany({
        where: { isActive: true },
        include: { zones: { where: { isActive: true }, orderBy: { name: "asc" } } },
        orderBy: { name: "asc" },
      }),
    ]);

    res.json({
      success: true,
      data: {
        config,
        categories,
        banners,
        restaurants,
        topRated: [...restaurants].sort((a, b) => Number(b.avgRating) - Number(a.avgRating)).slice(0, 6),
        popularDishes,
        coupons,
        cities,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/cities", async (_req, res, next) => {
  try {
    const cities = await prisma.city.findMany({
      where: { isActive: true },
      include: { zones: { where: { isActive: true } } },
    });
    res.json({ success: true, data: cities });
  } catch (err) {
    next(err);
  }
});

router.get("/restaurants", async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const cuisine = typeof req.query.cuisine === "string" ? req.query.cuisine.trim() : "";
    const area = typeof req.query.area === "string" ? req.query.area.trim() : "";
    const pureVeg = req.query.pureVeg === "true";
    const maxPrep = req.query.maxPrep ? Number(req.query.maxPrep) : undefined;
    const minRating = req.query.minRating ? Number(req.query.minRating) : undefined;
    const maxCost = req.query.maxCost ? Number(req.query.maxCost) : undefined;
    const sort = typeof req.query.sort === "string" ? req.query.sort : "default";

    const orderBy =
      sort === "rating"
        ? [{ avgRating: "desc" as const }]
        : sort === "eta"
          ? [{ prepTimeMins: "asc" as const }]
          : sort === "cost_asc"
            ? [{ costForTwo: "asc" as const }]
            : [{ isOpen: "desc" as const }, { avgRating: "desc" as const }];

    const capitalized = q ? q.charAt(0).toUpperCase() + q.slice(1).toLowerCase() : "";
    const restaurants = await prisma.restaurant.findMany({
      where: {
        approvalStatus: "APPROVED",
        ...(pureVeg ? { isPureVeg: true } : {}),
        ...(area && area !== "ALL" ? { area: { equals: area, mode: "insensitive" } } : {}),
        ...(cuisine ? { cuisines: { hasSome: [cuisine, cuisine.charAt(0).toUpperCase() + cuisine.slice(1)] } } : {}),
        ...(maxPrep ? { prepTimeMins: { lte: maxPrep } } : {}),
        ...(minRating ? { avgRating: { gte: minRating } } : {}),
        ...(maxCost ? { costForTwo: { lte: maxCost } } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { area: { contains: q, mode: "insensitive" } },
                { cuisines: { hasSome: [q, capitalized, q.toUpperCase()] } },
                { menuItems: { some: { name: { contains: q, mode: "insensitive" } } } },
              ],
            }
          : {}),
      },
      orderBy,
    });
    res.json({ success: true, data: restaurants });
  } catch (err) {
    next(err);
  }
});

router.get("/suggestions", async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (!q) {
      res.json({ success: true, data: [] });
      return;
    }
    const [rests, items] = await Promise.all([
      prisma.restaurant.findMany({
        where: { approvalStatus: "APPROVED", name: { contains: q, mode: "insensitive" } },
        select: { id: true, name: true, area: true },
        take: 5,
      }),
      prisma.menuItem.findMany({
        where: { isAvailable: true, name: { contains: q, mode: "insensitive" } },
        select: { id: true, name: true, restaurantId: true, price: true },
        take: 5,
      }),
    ]);
    res.json({
      success: true,
      data: [
        ...rests.map((r) => ({ type: "RESTAURANT", id: r.id, label: r.name, sub: r.area })),
        ...items.map((i) => ({ type: "DISH", id: i.restaurantId, label: i.name, sub: `₹${i.price}` })),
      ],
    });
  } catch (err) {
    next(err);
  }
});

router.get("/restaurants/:id", async (req, res, next) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.params.id },
      include: {
        mealPlans: { where: { isActive: true }, orderBy: { price: "asc" } },
        menuCategories: {
          orderBy: { sortOrder: "asc" },
          include: {
            items: {
              include: { variants: true, addons: true },
              orderBy: [{ isBestseller: "desc" }, { name: "asc" }],
            },
          },
        },
        reviews: {
          where: { isHidden: false },
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
        coupons: { where: { isActive: true } },
      },
    });
    if (!restaurant) throw new AppError("Restaurant not found", 404);
    res.json({ success: true, data: restaurant });
  } catch (err) {
    next(err);
  }
});

// Smart Budget & Preference Food Assistant (real DB menu items only — zero fabricated results)
router.get("/ai-suggest", async (req, res, next) => {
  try {
    const budget = Math.max(50, Number(req.query.budget || 250));
    const diet = typeof req.query.diet === "string" ? req.query.diet.toUpperCase() : "ANY"; // VEG | NON_VEG | ANY
    const group = typeof req.query.group === "string" ? req.query.group.toUpperCase() : "ALL"; // DINING | TIFFIN_MESS_CLOUD | ALL
    const mood = typeof req.query.mood === "string" ? req.query.mood.toLowerCase().trim() : "";

    const venueFilter =
      group === "DINING"
        ? { in: ["RESTAURANT", "CAFE", "HOTEL"] as any }
        : group === "TIFFIN_MESS_CLOUD"
          ? { in: ["TIFFIN", "MESS", "CLOUD_KITCHEN"] as any }
          : undefined;

    const items = await prisma.menuItem.findMany({
      where: {
        isAvailable: true,
        ...(diet === "VEG" ? { isVeg: true } : diet === "NON_VEG" ? { isVeg: false } : {}),
        restaurant: {
          approvalStatus: "APPROVED",
          isOpen: true,
          ...(venueFilter ? { venueType: venueFilter } : {}),
        },
      },
      include: {
        restaurant: {
          select: { id: true, name: true, area: true, venueType: true, avgRating: true, prepTimeMins: true },
        },
      },
      take: 80,
    });

    const filtered = items
      .map((item) => {
        const effectivePrice = Number(item.discountPrice ?? item.price);
        let score = 0;
        if (effectivePrice <= budget) score += 50;
        if (item.isBestseller) score += 18;
        score += Number(item.restaurant.avgRating || 0) * 5;
        if (effectivePrice <= budget) {
          score += Math.max(0, 15 - Math.abs(budget * 0.75 - effectivePrice) / 15);
        }
        if (
          mood &&
          (item.name.toLowerCase().includes(mood) ||
            (item.description || "").toLowerCase().includes(mood) ||
            item.restaurant.venueType.toLowerCase().includes(mood))
        ) {
          score += 30;
        }
        return {
          id: item.id,
          name: item.name,
          description: item.description,
          price: effectivePrice,
          isVeg: item.isVeg,
          isBestseller: item.isBestseller,
          restaurant: item.restaurant,
          score: Math.round(score),
          reason:
            effectivePrice <= budget
              ? `Fits ₹${budget} budget${item.isBestseller ? " • Bestseller" : ""}${item.isVeg ? " • Veg" : ""}`
              : "Slightly above budget — top rated pick",
        };
      })
      .filter((x) => x.price <= budget * 1.15)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    res.json({
      success: true,
      data: {
        summary:
          filtered.length > 0
            ? `Found ${filtered.length} real DINE FAST picks around ₹${budget}${diet === "VEG" ? " (Veg)" : diet === "NON_VEG" ? " (Non-Veg)" : ""}.`
            : `No available dishes found under ₹${budget}. Try raising your budget slightly.`,
        suggestions: filtered,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/favourites", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const favs = await prisma.favourite.findMany({
      where: { userId: req.user!.id },
      include: { restaurant: true },
    });
    res.json({ success: true, data: favs });
  } catch (err) {
    next(err);
  }
});

router.post("/favourites/:restaurantId/toggle", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const restaurantId = req.params.restaurantId;
    const existing = await prisma.favourite.findUnique({
      where: { userId_restaurantId: { userId: req.user!.id, restaurantId } },
    });
    if (existing) {
      await prisma.favourite.delete({ where: { id: existing.id } });
      res.json({ success: true, data: { favourite: false } });
      return;
    }
    await prisma.favourite.create({ data: { userId: req.user!.id, restaurantId } });
    res.json({ success: true, data: { favourite: true } });
  } catch (err) {
    next(err);
  }
});

export default router;
