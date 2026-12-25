import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { OrderStatus } from '@biteroute/db';
import { ReviewsService } from './reviews.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('ReviewsService (eligibility, duplicates, edit limits & privacy)', () => {
  let service: ReviewsService;
  let prisma: any;
  let notifications: { createEvent: jest.Mock };

  beforeEach(() => {
    prisma = {
      order: { findFirst: jest.fn() },
      review: {
        create: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        aggregate: jest.fn().mockResolvedValue({ _avg: { restaurantRating: 4.5 }, _count: { _all: 2 } }),
      },
      restaurant: { update: jest.fn() },
      deliveryPartner: { update: jest.fn() },
    };
    notifications = { createEvent: jest.fn().mockResolvedValue({}) };
    service = new ReviewsService(
      prisma as PrismaService,
      notifications as unknown as NotificationsService,
    );
  });

  it('rejects reviewing an undelivered order', async () => {
    prisma.order.findFirst.mockResolvedValue({
      id: 'o1',
      status: OrderStatus.PREPARING,
      review: null,
    });
    await expect(
      service.submitReview('c1', { orderId: 'o1', restaurantRating: 5 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents duplicate review for the same order', async () => {
    prisma.order.findFirst.mockResolvedValue({
      id: 'o1',
      status: OrderStatus.DELIVERED,
      review: { id: 'existing' },
    });
    await expect(
      service.submitReview('c1', { orderId: 'o1', restaurantRating: 4 }),
    ).rejects.toThrow(ConflictException);
  });

  it('blocks partner from replying to another restaurant review', async () => {
    prisma.review.findUnique.mockResolvedValue({
      id: 'rev-1',
      restaurant: { partner: { userId: 'other-partner' } },
    });
    await expect(
      service.partnerReply('partner-1', 'rev-1', 'Thanks!'),
    ).rejects.toThrow(ForbiddenException);
  });
});
