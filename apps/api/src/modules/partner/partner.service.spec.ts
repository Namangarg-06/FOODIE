import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ApprovalStatus, OrderStatus, RestaurantType } from '@biteroute/db';
import { PartnerService } from './partner.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('PartnerService (security & workflow tests)', () => {
  let service: PartnerService;
  let prisma: any;
  let notifications: { createEvent: jest.Mock };

  beforeEach(() => {
    prisma = {
      restaurantPartner: { findUnique: jest.fn(), update: jest.fn() },
      restaurant: { findFirst: jest.fn(), create: jest.fn(), findMany: jest.fn() },
      order: { findFirst: jest.fn(), update: jest.fn(), count: jest.fn(), findMany: jest.fn() },
      orderEvent: { create: jest.fn() },
      deliveryAssignment: { upsert: jest.fn() },
      payoutSettlement: { aggregate: jest.fn(), findMany: jest.fn() },
      $transaction: jest.fn((cb: any) => cb(prisma)),
    };
    notifications = { createEvent: jest.fn().mockResolvedValue({}) };
    service = new PartnerService(
      prisma as PrismaService,
      notifications as unknown as NotificationsService,
    );
  });

  it('creates new restaurants strictly in PENDING approval state', async () => {
    prisma.restaurantPartner.findUnique.mockResolvedValue({ id: 'partner-1' });
    prisma.restaurant.create.mockImplementation(async ({ data }: any) => {
      expect(data.approvalStatus).toBe(ApprovalStatus.PENDING);
      return { id: 'rest-1', ...data };
    });

    const created = await service.createRestaurant('user-1', {
      name: 'New Home Kitchen',
      restaurantType: RestaurantType.HOME_KITCHEN,
      addressLine: '12 Main St',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      latitude: 18.52,
      longitude: 73.85,
    });

    expect(created.approvalStatus).toBe(ApprovalStatus.PENDING);
  });

  it('blocks partner from editing another partner restaurant', async () => {
    prisma.restaurantPartner.findUnique.mockResolvedValue({ id: 'partner-1' });
    prisma.restaurant.findFirst.mockResolvedValue(null); // not owned by partner-1

    await expect(
      service.updateRestaurant('user-1', 'other-rest-id', { name: 'Hacked' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects invalid order status skip (PLACED -> READY_FOR_PICKUP)', async () => {
    prisma.restaurantPartner.findUnique.mockResolvedValue({ id: 'partner-1' });
    prisma.order.findFirst.mockResolvedValue({
      id: 'ord-1',
      status: OrderStatus.PLACED,
    });

    await expect(
      service.advanceOrderStatus('user-1', 'ord-1', OrderStatus.READY_FOR_PICKUP),
    ).rejects.toThrow(BadRequestException);
  });

  it('allows valid transition ACCEPTED -> PREPARING and logs OrderEvent', async () => {
    prisma.restaurantPartner.findUnique.mockResolvedValue({ id: 'partner-1' });
    prisma.order.findFirst.mockResolvedValue({
      id: 'ord-1',
      status: OrderStatus.ACCEPTED,
    });
    prisma.order.update.mockResolvedValue({
      id: 'ord-1',
      status: OrderStatus.PREPARING,
    });

    const updated = await service.advanceOrderStatus(
      'user-1',
      'ord-1',
      OrderStatus.PREPARING,
    );

    expect(updated.status).toBe(OrderStatus.PREPARING);
    expect(prisma.orderEvent.create).toHaveBeenCalledTimes(1);
  });

  it('separates estimated gross sales from confirmed payouts on dashboard', async () => {
    prisma.restaurantPartner.findUnique.mockResolvedValue({
      id: 'partner-1',
      approvalStatus: ApprovalStatus.APPROVED,
    });
    prisma.restaurant.findMany.mockResolvedValue([
      { id: 'r1', avgRating: 4.5, ratingCount: 10, isTemporarilyClosed: false },
    ]);
    prisma.order.count.mockResolvedValue(2);
    prisma.order.findMany.mockResolvedValue([
      { totalAmount: '300.00' },
      { totalAmount: '500.00' },
    ]);
    prisma.payoutSettlement.aggregate.mockResolvedValue({
      _sum: { netPayoutAmount: '250.00' },
    });

    const dash = await service.getDashboard('user-1');
    expect(dash.estimatedGrossSales).toBe(800);
    expect(dash.confirmedPayoutTotal).toBe(250);
    expect(dash.averageOrderValue).toBe(400);
  });
});
