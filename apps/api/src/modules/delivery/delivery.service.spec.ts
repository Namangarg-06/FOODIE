import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { ApprovalStatus, DeliveryStatus, OrderStatus } from '@biteroute/db';
import { DeliveryService } from './delivery.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('DeliveryService (approval, atomic dispatch & OTP tests)', () => {
  let service: DeliveryService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      deliveryPartner: { findUnique: jest.fn(), update: jest.fn() },
      deliveryAssignment: {
        updateMany: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      order: { update: jest.fn() },
      orderEvent: { create: jest.fn() },
      riderLocationLog: { create: jest.fn() },
      $transaction: jest.fn((cb: any) =>
        typeof cb === 'function' ? cb(prisma) : Promise.all(cb),
      ),
    };
    service = new DeliveryService(prisma as PrismaService);
  });

  it('blocks unapproved delivery partner from going online', async () => {
    prisma.deliveryPartner.findUnique.mockResolvedValue({
      id: 'dp1',
      approvalStatus: ApprovalStatus.PENDING,
      locationConsentGranted: true,
    });

    await expect(service.toggleAvailability('u1', true)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('blocks online toggle if location consent is not granted', async () => {
    prisma.deliveryPartner.findUnique.mockResolvedValue({
      id: 'dp1',
      approvalStatus: ApprovalStatus.APPROVED,
      locationConsentGranted: false,
    });

    await expect(service.toggleAvailability('u1', true)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('prevents duplicate order assignment with 409 Conflict', async () => {
    prisma.deliveryPartner.findUnique.mockResolvedValue({
      id: 'dp2',
      approvalStatus: ApprovalStatus.APPROVED,
      isOnline: true,
    });
    prisma.deliveryAssignment.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.acceptOffer('u2', 'asg-1')).rejects.toThrow(
      ConflictException,
    );
  });

  it('blocks marking DELIVERED when customer OTP is wrong', async () => {
    prisma.deliveryPartner.findUnique.mockResolvedValue({ id: 'dp1' });
    prisma.deliveryAssignment.findFirst.mockResolvedValue({
      id: 'asg-1',
      orderId: 'ord-1',
      status: DeliveryStatus.PICKED_UP,
      order: { id: 'ord-1', deliveryOtp: '4821', status: OrderStatus.OUT_FOR_DELIVERY },
    });

    await expect(
      service.completeDelivery('u1', 'asg-1', { deliveryOtp: '9999' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('completes delivery when customer OTP matches', async () => {
    prisma.deliveryPartner.findUnique.mockResolvedValue({ id: 'dp1' });
    prisma.deliveryAssignment.findFirst.mockResolvedValue({
      id: 'asg-1',
      orderId: 'ord-1',
      status: DeliveryStatus.PICKED_UP,
      order: { id: 'ord-1', deliveryOtp: '4821', status: OrderStatus.OUT_FOR_DELIVERY },
    });
    prisma.deliveryAssignment.update.mockResolvedValue({
      id: 'asg-1',
      status: DeliveryStatus.DELIVERED,
    });

    const res = await service.completeDelivery('u1', 'asg-1', {
      deliveryOtp: '4821',
    });
    expect(res.status).toBe(DeliveryStatus.DELIVERED);
    expect(prisma.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: OrderStatus.DELIVERED }),
      }),
    );
  });

  it('rejects location updates without consent', async () => {
    prisma.deliveryPartner.findUnique.mockResolvedValue({
      id: 'dp1',
      locationConsentGranted: false,
      isOnline: true,
    });

    await expect(
      service.updateLocation('u1', { latitude: 12.97, longitude: 77.59 }),
    ).rejects.toThrow(ForbiddenException);
  });
});
