import {
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  MealSlot,
  PaymentStatus,
  SubscriptionMealStatus,
  SubscriptionStatus,
} from '@biteroute/db';
import { SubscriptionsService } from './subscriptions.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('SubscriptionsService (cutoff, payment gate, pause & dedup)', () => {
  let service: SubscriptionsService;
  let prisma: any;
  let notifications: { createEvent: jest.Mock };

  beforeEach(() => {
    prisma = {
      customerSubscription: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      subscriptionMealRecord: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      subscriptionPauseHistory: { create: jest.fn(), updateMany: jest.fn() },
      $transaction: jest.fn((cb: any) => cb(prisma)),
    };
    notifications = { createEvent: jest.fn().mockResolvedValue({}) };
    service = new SubscriptionsService(
      prisma as PrismaService,
      notifications as unknown as NotificationsService,
    );
  });

  it('refuses to activate subscription without verified CAPTURED payment', async () => {
    prisma.customerSubscription.findUnique.mockResolvedValue({
      id: 'sub-1',
      status: SubscriptionStatus.PENDING_PAYMENT,
      payments: [{ status: PaymentStatus.PENDING, signatureVerified: false }],
    });

    await expect(service.activateAfterVerifiedPayment('sub-1')).rejects.toThrow(
      UnprocessableEntityException,
    );
  });

  it('rejects duplicate skip request on already skipped meal', async () => {
    prisma.customerSubscription.findFirst.mockResolvedValue({
      id: 'sub-1',
      status: SubscriptionStatus.ACTIVE,
      mealsSkipped: 1,
      maxSkipMeals: 5,
      plan: { skipCutoffMinutes: 180, extendOnSkip: false },
    });
    prisma.subscriptionMealRecord.findFirst.mockResolvedValue({
      id: 'm1',
      status: SubscriptionMealStatus.SKIPPED,
    });

    await expect(service.skipMeal('c1', 'sub-1', 'm1', {})).rejects.toThrow(
      ConflictException,
    );
  });

  it('rejects skipping meal after server-time cutoff has passed', async () => {
    const yesterday = new Date(Date.now() - 86_400_000);
    prisma.customerSubscription.findFirst.mockResolvedValue({
      id: 'sub-1',
      status: SubscriptionStatus.ACTIVE,
      mealsSkipped: 0,
      maxSkipMeals: 5,
      plan: { skipCutoffMinutes: 180, extendOnSkip: false },
    });
    prisma.subscriptionMealRecord.findFirst.mockResolvedValue({
      id: 'm1',
      status: SubscriptionMealStatus.SCHEDULED,
      serviceDate: yesterday,
      mealSlot: MealSlot.LUNCH,
    });

    await expect(service.skipMeal('c1', 'sub-1', 'm1', {})).rejects.toThrow(
      UnprocessableEntityException,
    );
  });

  it('enforces maxPauseDays limit when pausing subscription', async () => {
    prisma.customerSubscription.findFirst.mockResolvedValue({
      id: 'sub-1',
      status: SubscriptionStatus.ACTIVE,
      endDate: new Date('2027-01-30'),
      plan: { maxPauseDays: 5, extendOnPause: true },
    });

    await expect(
      service.pauseSubscription('c1', 'sub-1', {
        pausedFrom: '2026-12-28',
        pausedUntil: '2027-01-10', // 14 days > 5 max
      }),
    ).rejects.toThrow(UnprocessableEntityException);
  });
});
