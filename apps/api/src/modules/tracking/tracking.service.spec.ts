import {
  BadRequestException,
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '@biteroute/db';
import { TrackingService } from './tracking.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('TrackingService (authorization, anti-spoofing & ETA)', () => {
  let service: TrackingService;
  let prisma: any;
  let config: { get: jest.Mock };

  beforeEach(() => {
    prisma = {
      order: { findUnique: jest.fn() },
      deliveryPartner: { findUnique: jest.fn(), update: jest.fn() },
      deliveryAssignment: { findFirst: jest.fn() },
      riderLocationLog: { create: jest.fn(), deleteMany: jest.fn() },
      $transaction: jest.fn((ops: any[]) => Promise.all(ops)),
    };
    config = { get: jest.fn().mockReturnValue('replace_me') };
    service = new TrackingService(
      prisma as PrismaService,
      config as unknown as ConfigService,
    );
  });

  it('blocks customers from publishing fake rider locations', async () => {
    await expect(
      service.recordAuthorizedRiderLocation(
        { id: 'c1', role: UserRole.CUSTOMER, email: null, phone: null },
        { assignmentId: 'a1', latitude: 12.97, longitude: 77.59 },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks unconsented rider from publishing location', async () => {
    prisma.deliveryPartner.findUnique.mockResolvedValue({
      id: 'dp1',
      isOnline: true,
      locationConsentGranted: false,
    });

    await expect(
      service.recordAuthorizedRiderLocation(
        { id: 'r1', role: UserRole.DELIVERY_PARTNER, email: null, phone: null },
        { assignmentId: 'a1', latitude: 12.97, longitude: 77.59 },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks rider from publishing location for an unassigned delivery', async () => {
    prisma.deliveryPartner.findUnique.mockResolvedValue({
      id: 'dp1',
      isOnline: true,
      locationConsentGranted: true,
    });
    prisma.deliveryAssignment.findFirst.mockResolvedValue(null);

    await expect(
      service.recordAuthorizedRiderLocation(
        { id: 'r1', role: UserRole.DELIVERY_PARTNER, email: null, phone: null },
        { assignmentId: 'other-assignment', latitude: 12.97, longitude: 77.59 },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('refuses to fake route ETA when GOOGLE_MAPS_SERVER_API_KEY is missing', async () => {
    await expect(service.getRouteEta(12.97, 77.59, 12.95, 77.61)).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('denies customer from joining another customer order room', async () => {
    prisma.order.findUnique.mockResolvedValue({
      customerId: 'someone-else',
      restaurant: { partner: { userId: 'partner-1' } },
      deliveryAssignment: { deliveryPartner: { userId: 'rider-1' } },
    });

    const allowed = await service.canJoinOrderRoom(
      { id: 'c1', role: UserRole.CUSTOMER, email: null, phone: null },
      'ord-1',
    );
    expect(allowed).toBe(false);
  });

  it('purges expired location breadcrumbs according to retention window', async () => {
    prisma.riderLocationLog.deleteMany.mockResolvedValue({ count: 14 });
    const res = await service.purgeExpiredLocationLogs(30);
    expect(res.deletedCount).toBe(14);
  });

  it('rejects NaN and null-island (0, 0) GPS coordinates', async () => {
    await expect(
      service.recordAuthorizedRiderLocation(
        { id: 'r1', role: UserRole.DELIVERY_PARTNER, email: null, phone: null },
        { assignmentId: 'a1', latitude: Number.NaN, longitude: 75.89 },
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.recordAuthorizedRiderLocation(
        { id: 'r1', role: UserRole.DELIVERY_PARTNER, email: null, phone: null },
        { assignmentId: 'a1', latitude: 0, longitude: 0 },
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
