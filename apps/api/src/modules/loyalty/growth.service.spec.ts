import { BadRequestException } from '@nestjs/common';
import { CampaignStatus } from '@biteroute/db';
import { GrowthService } from './growth.service';

describe('GrowthService (campaigns, QR separation & scenarios)', () => {
  const makePrisma = () => ({
    adminAuditLog: { create: jest.fn().mockResolvedValue({}) },
    marketingCampaign: {
      findUnique: jest.fn(),
      update: jest.fn().mockImplementation(({ data }) => Promise.resolve(data)),
    },
    restaurantQrCode: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  });

  it('blocks activating a paid campaign without explicit confirmApproval', async () => {
    const prisma = makePrisma();
    prisma.marketingCampaign.findUnique.mockResolvedValue({
      id: 'c1',
      status: CampaignStatus.PENDING_APPROVAL,
      isPaid: true,
      budgetInr: 10000,
      approvedBy: null,
      approvedAt: null,
    });
    const service = new GrowthService(prisma as never);

    await expect(
      service.updateCampaignStatus('admin-1', 'c1', {
        status: CampaignStatus.ACTIVE,
        confirmApproval: false,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('increments scanCount ONLY on QR scan — never orderCount', async () => {
    const prisma = makePrisma();
    prisma.restaurantQrCode.findUnique.mockResolvedValue({
      id: 'qr1',
      code: 'QRABCDEF12',
      isActive: true,
      scanCount: 5,
      orderCount: 1,
    });
    prisma.restaurantQrCode.update.mockResolvedValue({
      code: 'QRABCDEF12',
      targetType: 'DIGITAL_MENU',
      targetUrl: 'https://biteroute.in/r/1',
      scanCount: 6,
      orderCount: 1,
    });
    const service = new GrowthService(prisma as never);

    const res = await service.recordQrScan('QRABCDEF12');
    expect(prisma.restaurantQrCode.update).toHaveBeenCalledWith({
      where: { id: 'qr1' },
      data: { scanCount: { increment: 1 } },
    });
    expect(res.scanCount).toBe(6);
    expect(res.orderCount).toBe(1);
  });

  it('computes restaurant benefit comparison without promising sales', () => {
    const prisma = makePrisma();
    const service = new GrowthService(prisma as never);

    const res = service.calculateRestaurantBenefit({
      monthlyOrders: 100,
      avgOrderValue: 250,
      biterouteCommissionPercent: 15,
      otherPlatformCommissionPercent: 25,
    });

    expect(res.monthlyGrossFoodSales).toBe(25000);
    expect(res.biterouteCommission).toBe(3750);
    expect(res.otherPlatformCommission).toBe(6250);
    expect(res.estimatedMonthlyDifference).toBe(2500);
  });

  it('labels growth scenario output as ASSUMPTIONS_ONLY', () => {
    const prisma = makePrisma();
    const service = new GrowthService(prisma as never);

    const res = service.calculateGrowthScenario({
      monthlyOrders: 1000,
      avgOrderValue: 250,
      commissionPercent: 15,
      avgDeliveryRevenuePerOrder: 25,
      avgRiderCostPerOrder: 35,
      avgPromoCostPerOrder: 10,
      gatewayFeePercent: 2,
      subscriptionMonthlyNetRevenue: 15000,
      fixedMonthlyOperatingCost: 80000,
      monthlyMarketingSpend: 20000,
      assumedNewCustomers: 200,
    });

    expect(res.label).toBe('ASSUMPTIONS_ONLY');
    expect(res.estimatedCacInr).toBe(100);
    expect(res.grossOrderValueNotRevenue).toBe(250000);
  });
});
