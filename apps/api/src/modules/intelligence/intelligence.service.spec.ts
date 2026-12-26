import { ForbiddenException } from '@nestjs/common';
import { AdminHierarchyRole, UserRole } from '@biteroute/db';
import {
  hasAdminPermission,
  IntelligenceService,
  levenshteinDistance,
} from './intelligence.service';

describe('IntelligenceService (recommendations, search, allocation, multi-city & RBAC)', () => {
  const makePrisma = () => ({
    consentRecord: { findFirst: jest.fn() },
    order: { findMany: jest.fn(), aggregate: jest.fn() },
    restaurant: { findMany: jest.fn(), count: jest.fn() },
    deliveryPartner: { findMany: jest.fn() },
    city: { findUnique: jest.fn().mockResolvedValue(null), create: jest.fn() },
    adminAuditLog: { create: jest.fn().mockResolvedValue({}) },
  });

  it('computes typo tolerance accurately with Levenshtein distance', () => {
    expect(levenshteinDistance('biryani', 'biryani')).toBe(0);
    expect(levenshteinDistance('biryani', 'biriyani')).toBe(1);
    expect(levenshteinDistance('tiffin', 'tifin')).toBe(1);
  });

  it('respects personalization opt-out consent', async () => {
    const prisma = makePrisma();
    prisma.consentRecord.findFirst.mockResolvedValue({ granted: false });
    prisma.restaurant.findMany.mockResolvedValue([]);
    const service = new IntelligenceService(prisma as never);

    const res = await service.getRecommendations('u1', {});
    expect(res.isPersonalized).toBe(false);
    expect(prisma.order.findMany).not.toHaveBeenCalled();
    expect(res.sections.orderAgain).toEqual([]);
  });

  it('queries ONLY riders with fresh GPS when scoring delivery allocation', async () => {
    const prisma = makePrisma();
    prisma.deliveryPartner.findMany.mockResolvedValue([]);
    const service = new IntelligenceService(prisma as never);

    const res = await service.scoreEligibleRiders({
      restaurantLat: 22.7533,
      restaurantLng: 75.8937,
      customerLat: 22.74,
      customerLng: 75.89,
      maxGpsAgeMinutes: 5,
    });
    expect(prisma.deliveryPartner.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          currentLat: { not: null },
          currentLng: { not: null },
        }),
      }),
    );
    expect(res.eligibleCount).toBe(0);
  });

  it('creates new cities as inactive by default until validated', async () => {
    const prisma = makePrisma();
    prisma.city.create.mockImplementation(({ data }) => Promise.resolve({ id: 'c1', ...data }));
    const service = new IntelligenceService(prisma as never);

    const city = await service.createCity('admin-1', {
      name: 'Bhopal',
      code: 'BHOPAL',
      state: 'Madhya Pradesh',
      centerLat: 23.2599,
      centerLng: 77.4126,
    });
    expect(city.isActive).toBe(false);
  });

  it('enforces scoped multi-role admin hierarchy permissions', () => {
    expect(hasAdminPermission(AdminHierarchyRole.SUPER_ADMIN, 'anything:delete')).toBe(true);
    expect(hasAdminPermission(AdminHierarchyRole.FINANCE_MANAGER, 'refunds:approve')).toBe(true);
    expect(hasAdminPermission(AdminHierarchyRole.CUSTOMER_SUPPORT, 'refunds:approve')).toBe(false);
    expect(hasAdminPermission(AdminHierarchyRole.MARKETING_MANAGER, 'campaigns:manage')).toBe(true);
  });

  it('blocks a restaurant partner from reading another restaurant insights (IDOR fix)', async () => {
    const prisma = makePrisma();
    prisma.restaurant = {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn().mockResolvedValue({
        id: 'rest-2',
        name: 'Other Kitchen',
        avgRating: 4.5,
        ratingCount: 10,
        partner: { userId: 'owner-2' },
      }),
    } as never;
    const service = new IntelligenceService(prisma as never);

    await expect(
      service.getRestaurantInsights('rest-2', {
        id: 'owner-1',
        role: UserRole.RESTAURANT_PARTNER,
        email: null,
        phone: null,
      }),
    ).rejects.toThrow(ForbiddenException);
  });
});
