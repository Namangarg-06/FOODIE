import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AdminHierarchyRole,
  ApprovalStatus,
  DeliveryStatus,
  FoodType,
  OrderStatus,
  Prisma,
  SubscriptionStatus,
  UserRole,
} from '@biteroute/db';
import { AuthUser } from '../../common/types/auth-user.type';
import { calculateDistanceKm } from '../../common/utils/geo.util';
import { PrismaService } from '../../prisma/prisma.service';
import {
  AssignAdminRoleDto,
  CreateCityDto,
  RecommendationsQueryDto,
  ScoreRidersDto,
  SmartSearchQueryDto,
  UpdateCityDto,
} from './dto/intelligence.dto';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Simple zero-dependency Levenshtein distance for typo-tolerant search.
 */
export function levenshteinDistance(a: string, b: string): number {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  if (s === t) return 0;
  if (!s.length) return t.length;
  if (!t.length) return s.length;

  const prev = Array.from({ length: t.length + 1 }, (_, i) => i);
  for (let i = 1; i <= s.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= t.length; j++) {
      const temp = prev[j];
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + cost);
      diag = temp;
    }
  }
  return prev[t.length];
}

export const ADMIN_ROLE_DEFAULT_PERMISSIONS: Record<AdminHierarchyRole, string[]> = {
  SUPER_ADMIN: ['*'],
  CITY_MANAGER: ['city:read', 'city:manage', 'restaurants:approve', 'riders:approve', 'orders:monitor'],
  OPERATIONS_MANAGER: ['orders:monitor', 'alerts:manage', 'riders:dispatch', 'zones:manage'],
  RESTAURANT_SUPPORT: ['restaurants:read', 'menus:moderate', 'leads:manage'],
  CUSTOMER_SUPPORT: ['tickets:manage', 'orders:read', 'refunds:request'],
  FINANCE_MANAGER: ['payments:read', 'refunds:approve', 'commissions:manage', 'settlements:manage'],
  MARKETING_MANAGER: ['campaigns:manage', 'coupons:manage', 'qr:manage', 'analytics:read'],
};

export function hasAdminPermission(
  role: AdminHierarchyRole,
  permission: string,
  extraPermissions: string[] = [],
): boolean {
  const defaults = ADMIN_ROLE_DEFAULT_PERMISSIONS[role] ?? [];
  return (
    defaults.includes('*') ||
    defaults.includes(permission) ||
    extraPermissions.includes(permission)
  );
}

@Injectable()
export class IntelligenceService {
  constructor(private readonly prisma: PrismaService) {}

  private async logAudit(
    adminId: string,
    action: string,
    entityType: string,
    entityId: string,
    metadata?: Record<string, unknown>,
  ) {
    await this.prisma.adminAuditLog.create({
      data: {
        adminId,
        action,
        entityType,
        entityId,
        metadata: metadata as Prisma.InputJsonValue | undefined,
      },
    });
  }

  // ---------------------------------------------------------------------------
  // 1. Consent-First, Explainable Food Recommendation Engine
  //    (NO paid black-box AI, NO unsupported health or medical claims!)
  // ---------------------------------------------------------------------------

  async setPersonalizationPreference(userId: string, allow: boolean) {
    return this.prisma.consentRecord.create({
      data: {
        userId,
        purpose: 'PERSONALIZATION',
        granted: allow,
        version: 'v1',
      },
    });
  }

  async getRecommendations(userId: string, query: RecommendationsQueryDto) {
    const latestConsent = await this.prisma.consentRecord.findFirst({
      where: { userId, purpose: 'PERSONALIZATION' },
      orderBy: { recordedAt: 'desc' },
    });
    const isPersonalized = latestConsent ? latestConsent.granted : true;

    const pastOrders = isPersonalized
      ? await this.prisma.order.findMany({
          where: { customerId: userId, status: OrderStatus.DELIVERED },
          select: {
            restaurantId: true,
            items: { select: { menuItemId: true, itemNameSnapshot: true } },
          },
          orderBy: { deliveredAt: 'desc' },
          take: 25,
        })
      : [];

    const orderedRestaurantCounts = new Map<string, number>();
    const orderedItemIds = new Set<string>();
    for (const o of pastOrders) {
      orderedRestaurantCounts.set(
        o.restaurantId,
        (orderedRestaurantCounts.get(o.restaurantId) ?? 0) + 1,
      );
      for (const it of o.items) {
        if (it.menuItemId) orderedItemIds.add(it.menuItemId);
      }
    }

    const hour = new Date().getHours();
    const mealSlotHint =
      hour < 11 ? 'Breakfast' : hour < 16 ? 'Lunch' : hour < 19 ? 'Snacks' : 'Dinner';

    const restaurants = await this.prisma.restaurant.findMany({
      where: {
        approvalStatus: ApprovalStatus.APPROVED,
        isActive: true,
        isTemporarilyClosed: false,
        deletedAt: null,
        ...(query.vegOnly ? { isPureVeg: true } : {}),
      },
      include: {
        branches: { select: { city: true, latitude: true, longitude: true }, take: 1 },
        menuItems: {
          where: {
            isAvailable: true,
            isRemovedByAdmin: false,
            ...(query.vegOnly ? { foodType: FoodType.VEG } : {}),
          },
          select: {
            id: true,
            name: true,
            basePrice: true,
            discountedPrice: true,
            foodType: true,
            isBestseller: true,
          },
          take: 10,
        },
      },
      take: 40,
    });

    const filteredRestaurants = query.city
      ? restaurants.filter((r) =>
          r.branches.some(
            (b) => b.city.toLowerCase() === query.city!.trim().toLowerCase(),
          ),
        )
      : restaurants;

    const scoredRestaurants = filteredRestaurants.map((r) => {
      let score = Number(r.avgRating) * 10;
      const reasons: string[] = [];

      const orderFreq = orderedRestaurantCounts.get(r.id) ?? 0;
      if (isPersonalized && orderFreq > 0) {
        score += Math.min(30, orderFreq * 10);
        reasons.push('Previously ordered by you');
      }

      if (query.lat !== undefined && query.lng !== undefined && r.branches[0]) {
        const km = calculateDistanceKm(
          query.lat,
          query.lng,
          Number(r.branches[0].latitude),
          Number(r.branches[0].longitude),
        );
        score += Math.max(0, 20 - km * 4);
        reasons.push(`Approx. ${km} km away`);
      }

      if (Number(r.avgRating) >= 4) reasons.push('Highly rated locally');

      return {
        id: r.id,
        name: r.name,
        avgRating: Number(r.avgRating),
        isPureVeg: r.isPureVeg,
        cuisines: r.cuisines,
        score: round2(score),
        reasons,
        menuItems: r.menuItems,
      };
    });

    scoredRestaurants.sort((a, b) => b.score - a.score);

    const allItems = scoredRestaurants.flatMap((r) =>
      r.menuItems.map((m) => ({
        id: m.id,
        name: m.name,
        restaurantId: r.id,
        restaurantName: r.name,
        effectivePrice: Number(m.discountedPrice ?? m.basePrice),
        foodType: m.foodType,
        isBestseller: m.isBestseller,
        reasons: r.reasons,
      })),
    );

    const budgetCap = query.maxBudget ?? 180;

    return {
      isPersonalized,
      mealSlotHint,
      privacyNote: isPersonalized
        ? 'Ranked from your order history, rating, availability & optional location. Opt out anytime via personalization consent.'
        : 'Personalization disabled — showing popularity & availability rankings only.',
      disclaimer:
        'BiteRoute does not use AI to make medical or nutritional health claims.',
      sections: {
        recommendedForYou: allItems.slice(0, 8),
        orderAgain: isPersonalized
          ? allItems.filter((i) => orderedItemIds.has(i.id)).slice(0, 8)
          : [],
        popularNearYou: scoredRestaurants.slice(0, 6).map(({ menuItems: _m, ...rest }) => rest),
        trendingMeals: allItems.filter((i) => i.isBestseller).slice(0, 8),
        budgetFriendly: allItems
          .filter((i) => i.effectivePrice <= budgetCap)
          .sort((a, b) => a.effectivePrice - b.effectivePrice)
          .slice(0, 8),
        favouriteRestaurants: isPersonalized
          ? scoredRestaurants
              .filter((r) => (orderedRestaurantCounts.get(r.id) ?? 0) > 0)
              .slice(0, 5)
              .map(({ menuItems: _m, ...rest }) => rest)
          : [],
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 2. Smart Search (Restaurants, Foods, Cuisines, Mess/Tiffins + Typo Tolerance)
  // ---------------------------------------------------------------------------

  async smartSearch(userId: string | null, dto: SmartSearchQueryDto) {
    const q = dto.q.trim().toLowerCase();
    if (!q) throw new BadRequestException('Search query cannot be empty.');

    const [restaurants, menuItems, messProviders, mealPlans] = await Promise.all([
      this.prisma.restaurant.findMany({
        where: {
          approvalStatus: ApprovalStatus.APPROVED,
          isActive: true,
          deletedAt: null,
          ...(dto.vegOnly ? { isPureVeg: true } : {}),
        },
        select: {
          id: true,
          name: true,
          cuisines: true,
          avgRating: true,
          isPureVeg: true,
          branches: { select: { city: true }, take: 1 },
        },
        take: 100,
      }),
      this.prisma.menuItem.findMany({
        where: {
          isAvailable: true,
          isRemovedByAdmin: false,
          ...(dto.vegOnly ? { foodType: FoodType.VEG } : {}),
        },
        select: {
          id: true,
          name: true,
          basePrice: true,
          discountedPrice: true,
          foodType: true,
          restaurantId: true,
          restaurant: { select: { name: true, avgRating: true } },
        },
        take: 200,
      }),
      this.prisma.messTiffinProvider.findMany({
        where: {
          approvalStatus: ApprovalStatus.APPROVED,
          isActive: true,
          deletedAt: null,
          ...(dto.vegOnly ? { isPureVeg: true } : {}),
          ...(dto.city ? { city: { equals: dto.city, mode: 'insensitive' } } : {}),
        },
        select: { id: true, name: true, city: true, avgRating: true, isPureVeg: true },
        take: 50,
      }),
      this.prisma.subscriptionPlan.findMany({
        where: { approvalStatus: ApprovalStatus.APPROVED, isActive: true },
        select: { id: true, name: true, durationType: true, price: true, providerId: true },
        take: 50,
      }),
    ]);

    const fuzzyMatch = (text: string): boolean => {
      const lower = text.toLowerCase();
      if (lower.includes(q)) return true;
      const tokens = lower.split(/\s+/);
      return tokens.some((tok) => tok.length >= 3 && levenshteinDistance(tok, q) <= 2);
    };

    const matchedRestaurants = restaurants.filter(
      (r) =>
        (!dto.city ||
          r.branches.some((b) => b.city.toLowerCase() === dto.city!.toLowerCase())) &&
        (fuzzyMatch(r.name) || r.cuisines.some((c) => fuzzyMatch(c))),
    );

    let matchedFoods = menuItems
      .map((m) => ({
        ...m,
        effectivePrice: Number(m.discountedPrice ?? m.basePrice),
      }))
      .filter(
        (m) =>
          fuzzyMatch(m.name) &&
          (dto.maxPrice === undefined || m.effectivePrice <= dto.maxPrice),
      );

    if (dto.sortBy === 'price_asc') {
      matchedFoods = matchedFoods.sort((a, b) => a.effectivePrice - b.effectivePrice);
    } else if (dto.sortBy === 'rating') {
      matchedFoods = matchedFoods.sort(
        (a, b) => Number(b.restaurant.avgRating) - Number(a.restaurant.avgRating),
      );
    }

    const matchedMess = messProviders.filter((p) => fuzzyMatch(p.name));
    const matchedPlans = mealPlans.filter((pl) => fuzzyMatch(pl.name));

    const resultsCount =
      matchedRestaurants.length +
      matchedFoods.length +
      matchedMess.length +
      matchedPlans.length;

    await this.prisma.searchEvent.create({
      data: {
        userId,
        query: q.slice(0, 120),
        cityCode: dto.city?.toUpperCase() || null,
        resultsCount,
      },
    });

    return {
      query: q,
      resultsCount,
      restaurants: matchedRestaurants.slice(0, 20),
      foods: matchedFoods.slice(0, 30),
      messAndTiffins: matchedMess.slice(0, 15),
      mealPlans: matchedPlans.slice(0, 15),
    };
  }

  async getSearchConversionStats() {
    const [totalSearches, convertedSearches, topQueries] = await Promise.all([
      this.prisma.searchEvent.count(),
      this.prisma.searchEvent.count({ where: { convertedToOrder: true } }),
      this.prisma.searchEvent.groupBy({
        by: ['query'],
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 10,
      }),
    ]);

    return {
      totalSearches,
      convertedSearches,
      conversionRatePercent:
        totalSearches > 0 ? round2((convertedSearches / totalSearches) * 100) : 0,
      topQueries: topQueries.map((q) => ({ query: q.query, count: q._count.id })),
    };
  }

  // ---------------------------------------------------------------------------
  // 3. Intelligent Delivery Partner Allocation Scorer
  //    (Excludes stale/missing GPS — never assigns blindly!)
  // ---------------------------------------------------------------------------

  async scoreEligibleRiders(dto: ScoreRidersDto) {
    const maxGpsAgeMs = (dto.maxGpsAgeMinutes ?? 10) * 60_000;
    const maxActive = dto.maxActiveOrdersPerRider ?? 2;
    const freshCutoff = new Date(Date.now() - maxGpsAgeMs);

    const riders = await this.prisma.deliveryPartner.findMany({
      where: {
        approvalStatus: ApprovalStatus.APPROVED,
        isOnline: true,
        currentLat: { not: null },
        currentLng: { not: null },
        lastLocationAt: { gte: freshCutoff },
      },
      include: {
        user: { select: { fullName: true } },
        assignments: {
          where: {
            status: {
              in: [DeliveryStatus.ASSIGNED, DeliveryStatus.PICKED_UP],
            },
          },
          select: { id: true },
        },
      },
    });

    const dropDistanceKm = calculateDistanceKm(
      dto.restaurantLat,
      dto.restaurantLng,
      dto.customerLat,
      dto.customerLng,
    );

    const candidates = riders
      .filter((r) => r.assignments.length < maxActive)
      .map((r) => {
        const riderToRestaurantKm = calculateDistanceKm(
          Number(r.currentLat),
          Number(r.currentLng),
          dto.restaurantLat,
          dto.restaurantLng,
        );
        const activeLoad = r.assignments.length;
        // Lower score is better: distance + active load penalty - rating bonus
        const allocationScore = round2(
          riderToRestaurantKm * 2 + activeLoad * 4 - Number(r.avgRating) * 0.5,
        );
        return {
          deliveryPartnerId: r.id,
          name: r.user.fullName,
          vehicleType: r.vehicleType,
          riderToRestaurantKm,
          restaurantToCustomerKm: dropDistanceKm,
          activeAssignments: activeLoad,
          avgRating: Number(r.avgRating),
          lastLocationAt: r.lastLocationAt,
          allocationScore,
        };
      })
      .sort((a, b) => a.allocationScore - b.allocationScore);

    return {
      freshGpsRequiredWithinMins: dto.maxGpsAgeMinutes ?? 10,
      eligibleCount: candidates.length,
      candidates,
      note: 'Final assignment MUST still execute atomically inside DeliveryService to prevent duplicates.',
    };
  }

  // ---------------------------------------------------------------------------
  // 4. Business Intelligence & Clearly Labeled Demand Forecast
  // ---------------------------------------------------------------------------

  async getBusinessIntelligence() {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86_400_000);

    const [
      deliveredAgg,
      recentOrders,
      refundAgg,
      riderPayoutAgg,
      subAgg,
      cities,
      activeRestaurants,
      activeSubs,
    ] = await Promise.all([
      this.prisma.order.aggregate({
        where: { status: OrderStatus.DELIVERED },
        _sum: {
          subtotal: true,
          deliveryFee: true,
          platformFee: true,
          discountAmount: true,
          totalAmount: true,
        },
        _count: { id: true },
      }),
      this.prisma.order.findMany({
        where: { createdAt: { gte: thirtyDaysAgo }, status: OrderStatus.DELIVERED },
        select: { createdAt: true, totalAmount: true },
      }),
      this.prisma.refund.aggregate({
        where: { status: 'PROCESSED' },
        _sum: { amount: true },
      }),
      this.prisma.riderPayoutSettlement.aggregate({
        where: { status: 'PAID' },
        _sum: { netPayoutAmount: true },
      }),
      this.prisma.customerSubscription.aggregate({
        where: { status: SubscriptionStatus.ACTIVE },
        _sum: { pricePaid: true },
      }),
      this.prisma.city.findMany({ orderBy: { name: 'asc' } }),
      this.prisma.restaurant.count({
        where: { approvalStatus: ApprovalStatus.APPROVED, isActive: true, deletedAt: null },
      }),
      this.prisma.customerSubscription.count({
        where: { status: SubscriptionStatus.ACTIVE },
      }),
    ]);

    const grossOrderValue = round2(Number(deliveredAgg._sum.totalAmount ?? 0));
    const foodSubtotal = round2(Number(deliveredAgg._sum.subtotal ?? 0));
    const deliveryRevenue = round2(Number(deliveredAgg._sum.deliveryFee ?? 0));
    const platformFeeRevenue = round2(Number(deliveredAgg._sum.platformFee ?? 0));
    const totalDiscounts = round2(Number(deliveredAgg._sum.discountAmount ?? 0));
    const processedRefunds = round2(Number(refundAgg._sum.amount ?? 0));
    const confirmedRiderPayouts = round2(
      Number(riderPayoutAgg._sum.netPayoutAmount ?? 0),
    );
    const activeSubscriptionValue = round2(Number(subAgg._sum.pricePaid ?? 0));

    // Simple 30-day moving average forecast (ESTIMATE ONLY!)
    const ordersLast30d = recentOrders.length;
    const projectedNext7dOrders = Math.round((ordersLast30d / 30) * 7);
    const projectedNext30dOrders = ordersLast30d;

    return {
      dataSource: 'LIVE_DATABASE',
      financials: {
        grossOrderValueNotRevenue: grossOrderValue,
        foodSubtotal,
        deliveryRevenueCollected: deliveryRevenue,
        platformFeeRevenueCollected: platformFeeRevenue,
        discountsApplied: totalDiscounts,
        processedRefunds,
        confirmedRiderPayouts,
        activeSubscriptionGrossValue: activeSubscriptionValue,
        deliveredOrderCount: deliveredAgg._count.id,
      },
      network: {
        activeRestaurants,
        activeSubscriptions: activeSubs,
        configuredCities: cities.length,
        activeCities: cities.filter((c) => c.isActive).length,
      },
      forecast: {
        label: 'ESTIMATE_ONLY_NOT_ACTUAL_RESULTS',
        method: '30-day trailing moving average',
        ordersLast30d,
        estimatedNext7dOrders: projectedNext7dOrders,
        estimatedNext30dOrders: projectedNext30dOrders,
        estimatedRidersNeededAtPeak: Math.max(1, Math.ceil((ordersLast30d / 30) * 0.25)),
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 5. Restaurant Intelligence Dashboard (Partner-Scoped)
  // ---------------------------------------------------------------------------

  async getRestaurantInsights(restaurantId: string, requester: AuthUser) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: {
        id: true,
        name: true,
        avgRating: true,
        ratingCount: true,
        partner: { select: { userId: true } },
      },
    });
    if (!restaurant) throw new NotFoundException('Restaurant not found.');

    // Prevent IDOR: restaurant partners may only view insights for their OWN restaurant.
    if (
      requester.role === UserRole.RESTAURANT_PARTNER &&
      restaurant.partner.userId !== requester.id
    ) {
      throw new ForbiddenException(
        'You are not authorized to view insights for another restaurant.',
      );
    }

    const [orders, itemSales] = await Promise.all([
      this.prisma.order.findMany({
        where: { restaurantId, status: OrderStatus.DELIVERED },
        select: { customerId: true, placedAt: true, totalAmount: true },
      }),
      this.prisma.orderItem.groupBy({
        by: ['itemNameSnapshot'],
        where: { order: { restaurantId, status: OrderStatus.DELIVERED } },
        _sum: { quantity: true, lineTotal: true },
        orderBy: { _sum: { quantity: 'desc' } },
      }),
    ]);

    const customerCounts = new Map<string, number>();
    const hourBuckets = new Map<number, number>();
    for (const o of orders) {
      customerCounts.set(o.customerId, (customerCounts.get(o.customerId) ?? 0) + 1);
      if (o.placedAt) {
        const h = o.placedAt.getHours();
        hourBuckets.set(h, (hourBuckets.get(h) ?? 0) + 1);
      }
    }

    const repeatCustomers = Array.from(customerCounts.values()).filter((c) => c >= 2).length;
    const peakHours = Array.from(hourBuckets.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([hour, orderCount]) => ({ hour, orderCount }));

    const bestSellers = itemSales.slice(0, 5).map((i) => ({
      name: i.itemNameSnapshot,
      quantitySold: i._sum.quantity ?? 0,
      revenue: round2(Number(i._sum.lineTotal ?? 0)),
    }));
    const lowPerformers = itemSales
      .slice(-5)
      .reverse()
      .map((i) => ({
        name: i.itemNameSnapshot,
        quantitySold: i._sum.quantity ?? 0,
      }));

    const recommendations: string[] = [];
    if (orders.length === 0) {
      recommendations.push('No delivered orders yet — verify menu pricing, photos & availability.');
    } else {
      if (peakHours[0]) {
        recommendations.push(
          `Prepare extra kitchen stock before peak hour ${peakHours[0].hour}:00.`,
        );
      }
      if (repeatCustomers === 0) {
        recommendations.push(
          'Consider adding a repeat-order combo or weekly tiffin plan to drive retention.',
        );
      }
    }

    const { partner: _partner, ...publicRestaurant } = restaurant;

    return {
      restaurant: publicRestaurant,
      totalDeliveredOrders: orders.length,
      uniqueCustomers: customerCounts.size,
      repeatCustomers,
      peakHours,
      bestSellers,
      lowPerformers,
      recommendations,
    };
  }

  // ---------------------------------------------------------------------------
  // 6. Multi-City Management (No hardcoded Indore!)
  // ---------------------------------------------------------------------------

  listCities() {
    return this.prisma.city.findMany({ orderBy: [{ isActive: 'desc' }, { name: 'asc' }] });
  }

  async createCity(adminId: string, dto: CreateCityDto) {
    const code = dto.code.trim().toUpperCase();
    const existing = await this.prisma.city.findUnique({ where: { code } });
    if (existing) {
      throw new ConflictException(`City with code "${code}" already exists.`);
    }

    // New cities ALWAYS start inactive until unit economics & pilot readiness are validated!
    const city = await this.prisma.city.create({
      data: {
        name: dto.name.trim(),
        code,
        state: dto.state.trim(),
        centerLat: dto.centerLat,
        centerLng: dto.centerLng,
        taxConfig: (dto.taxConfig ?? {}) as Prisma.InputJsonValue,
        pricingConfig: (dto.pricingConfig ?? {}) as Prisma.InputJsonValue,
        operatingRules: (dto.operatingRules ?? {}) as Prisma.InputJsonValue,
        isActive: false,
      },
    });
    await this.logAudit(adminId, 'CITY_CREATED', 'City', city.id, { code });
    return city;
  }

  async updateCity(adminId: string, cityId: string, dto: UpdateCityDto) {
    const existing = await this.prisma.city.findUnique({ where: { id: cityId } });
    if (!existing) throw new NotFoundException('City not found.');

    const updated = await this.prisma.city.update({
      where: { id: cityId },
      data: {
        isActive: dto.isActive ?? existing.isActive,
        launchedAt: dto.isActive && !existing.launchedAt ? new Date() : existing.launchedAt,
        taxConfig: (dto.taxConfig ?? existing.taxConfig) as Prisma.InputJsonValue,
        pricingConfig: (dto.pricingConfig ?? existing.pricingConfig) as Prisma.InputJsonValue,
        operatingRules: (dto.operatingRules ?? existing.operatingRules) as Prisma.InputJsonValue,
      },
    });
    await this.logAudit(adminId, 'CITY_UPDATED', 'City', cityId, { isActive: updated.isActive });
    return updated;
  }

  // ---------------------------------------------------------------------------
  // 7. Scoped Multi-Role Admin Hierarchy
  // ---------------------------------------------------------------------------

  listAdminRoles() {
    return this.prisma.adminRoleAssignment.findMany({
      include: { city: { select: { id: true, name: true, code: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async assignAdminRole(adminId: string, dto: AssignAdminRoleDto) {
    const permissions =
      dto.permissions?.length
        ? dto.permissions
        : ADMIN_ROLE_DEFAULT_PERMISSIONS[dto.adminRole];

    const record = await this.prisma.adminRoleAssignment.create({
      data: {
        userId: dto.userId,
        adminRole: dto.adminRole,
        cityId: dto.cityId ?? null,
        permissions,
        assignedBy: adminId,
      },
    });
    await this.logAudit(
      adminId,
      'ADMIN_ROLE_ASSIGNED',
      'AdminRoleAssignment',
      record.id,
      { targetUserId: dto.userId, adminRole: dto.adminRole, cityId: dto.cityId ?? null },
    );
    return record;
  }
}
