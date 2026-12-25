import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import {
  ApprovalStatus,
  DeliveryStatus,
  MealSlot,
  OrderStatus,
  PaymentStatus,
  Prisma,
  SubscriptionMealStatus,
  SubscriptionStatus,
} from '@biteroute/db';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  CreateSubscriptionDto,
  DeclareHolidayDto,
  PauseSubscriptionDto,
  SkipMealDto,
} from './dto/subscriptions.dto';

const DEFAULT_SLOT_HOURS_UTC: Record<MealSlot, number> = {
  [MealSlot.BREAKFAST]: 3, // ~08:30 IST
  [MealSlot.LUNCH]: 7, // ~12:30 IST
  [MealSlot.DINNER]: 14, // ~19:30 IST
};

function startOfDayUtc(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

@Injectable()
export class SubscriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  // ---------------------------------------------------------------------------
  // 1. Customer Discovery (Only APPROVED providers & plans!)
  // ---------------------------------------------------------------------------

  listProviders(filters: { city?: string; pureVeg?: boolean; durationType?: string }) {
    return this.prisma.messTiffinProvider.findMany({
      where: {
        approvalStatus: ApprovalStatus.APPROVED,
        isActive: true,
        deletedAt: null,
        ...(filters.city ? { city: { equals: filters.city, mode: 'insensitive' } } : {}),
        ...(filters.pureVeg ? { isPureVeg: true } : {}),
      },
      include: {
        mealPlans: { where: { isActive: true } },
        subscriptionPlans: {
          where: {
            isActive: true,
            approvalStatus: ApprovalStatus.APPROVED,
            ...(filters.durationType
              ? { durationType: filters.durationType as any }
              : {}),
          },
        },
      },
      orderBy: { avgRating: 'desc' },
      take: 50,
    });
  }

  listDailyMenus(providerId: string) {
    return this.prisma.dailySubscriptionMenu.findMany({
      where: { providerId, isPublished: true },
      orderBy: [{ menuDate: 'asc' }, { mealSlot: 'asc' }],
      take: 60,
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Create Subscription (Strictly PENDING_PAYMENT until verified!)
  // ---------------------------------------------------------------------------

  async createSubscription(customerId: string, dto: CreateSubscriptionDto) {
    const plan = await this.prisma.subscriptionPlan.findFirst({
      where: {
        id: dto.subscriptionPlanId,
        isActive: true,
        approvalStatus: ApprovalStatus.APPROVED,
        provider: {
          approvalStatus: ApprovalStatus.APPROVED,
          isActive: true,
          deletedAt: null,
        },
      },
      include: {
        provider: true,
        mealPlan: true,
      },
    });

    if (!plan) {
      throw new NotFoundException(
        'Approved subscription plan not found or provider unavailable.',
      );
    }

    const activeCount = await this.prisma.customerSubscription.count({
      where: {
        providerId: plan.providerId,
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.PAUSED] },
      },
    });
    if (activeCount >= plan.provider.subscriptionCapacity) {
      throw new UnprocessableEntityException(
        'This provider has reached maximum subscriber capacity.',
      );
    }

    const address = await this.prisma.address.findFirst({
      where: { id: dto.addressId, userId: customerId },
    });
    if (!address) {
      throw new NotFoundException('Selected delivery address not found.');
    }

    const startDate = startOfDayUtc(new Date(dto.startDate));
    const today = startOfDayUtc(new Date());
    if (startDate < today) {
      throw new BadRequestException('Subscription start date cannot be in the past.');
    }

    // Generate unique scheduled meal dates honoring deliveryDaysOfWeek
    const scheduledMeals: { serviceDate: Date; mealSlot: MealSlot }[] = [];
    const cursor = new Date(startDate);
    let serviceDaysAdded = 0;
    const allowedDays =
      plan.deliveryDaysOfWeek.length > 0
        ? new Set(plan.deliveryDaysOfWeek)
        : new Set([0, 1, 2, 3, 4, 5, 6]);

    while (serviceDaysAdded < plan.durationDays) {
      const dow = cursor.getUTCDay();
      if (allowedDays.has(dow)) {
        for (const slot of plan.mealPlan.mealSlots) {
          scheduledMeals.push({
            serviceDate: new Date(cursor),
            mealSlot: slot,
          });
        }
        serviceDaysAdded++;
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    const endDate =
      scheduledMeals.length > 0
        ? scheduledMeals[scheduledMeals.length - 1].serviceDate
        : startDate;

    const subscriptionNumber = `SUB-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    const created = await this.prisma.customerSubscription.create({
      data: {
        subscriptionNumber,
        customerId,
        providerId: plan.providerId,
        subscriptionPlanId: plan.id,
        addressId: address.id,
        addressSnapshot: {
          label: address.label,
          addressLine1: address.addressLine1,
          city: address.city,
          state: address.state,
          postalCode: address.postalCode,
          latitude: Number(address.latitude),
          longitude: Number(address.longitude),
        } as Prisma.InputJsonValue,
        status: SubscriptionStatus.PENDING_PAYMENT,
        startDate,
        endDate,
        totalMealsIncluded: scheduledMeals.length,
        maxSkipMeals: plan.maxSkipMeals,
        pricePaid: plan.price,
        mealRecords: {
          create: scheduledMeals.map((m) => ({
            providerId: plan.providerId,
            serviceDate: m.serviceDate,
            mealSlot: m.mealSlot,
            status: SubscriptionMealStatus.SCHEDULED,
          })),
        },
      },
      include: { plan: true, provider: { select: { id: true, name: true } } },
    });

    await this.notifications.createEvent({
      userId: customerId,
      title: 'Subscription Created',
      body: `Subscription ${subscriptionNumber} is pending verified Razorpay payment.`,
      type: 'SUBSCRIPTION_PURCHASED',
      data: { subscriptionId: created.id },
    });

    return created;
  }

  /**
   * NEVER activates a paid subscription without a verified CAPTURED payment!
   */
  async activateAfterVerifiedPayment(subscriptionId: string) {
    const subscription = await this.prisma.customerSubscription.findUnique({
      where: { id: subscriptionId },
      include: { payments: true },
    });
    if (!subscription) throw new NotFoundException('Subscription not found.');
    if (subscription.status === SubscriptionStatus.ACTIVE) {
      return subscription;
    }

    const captured = subscription.payments.find(
      (p) => p.status === PaymentStatus.CAPTURED && p.signatureVerified,
    );
    if (!captured) {
      throw new UnprocessableEntityException(
        'Cannot activate subscription without a verified captured payment.',
      );
    }

    const updated = await this.prisma.customerSubscription.update({
      where: { id: subscriptionId },
      data: { status: SubscriptionStatus.ACTIVE },
    });

    await this.notifications.createEvent({
      userId: subscription.customerId,
      title: 'Subscription Activated!',
      body: `Your meal subscription ${subscription.subscriptionNumber} is now active.`,
      type: 'SUBSCRIPTION_ACTIVATED',
      data: { subscriptionId },
    });

    return updated;
  }

  // ---------------------------------------------------------------------------
  // 3. My Subscriptions, Schedule, Skip Meal, Pause & Resume
  // ---------------------------------------------------------------------------

  listMySubscriptions(customerId: string) {
    return this.prisma.customerSubscription.findMany({
      where: { customerId },
      include: {
        provider: { select: { id: true, name: true, city: true } },
        plan: true,
        mealRecords: {
          where: { status: SubscriptionMealStatus.SCHEDULED },
          orderBy: { serviceDate: 'asc' },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getSchedule(customerId: string, subscriptionId: string) {
    const sub = await this.prisma.customerSubscription.findFirst({
      where: { id: subscriptionId, customerId },
    });
    if (!sub) throw new NotFoundException('Subscription not found.');

    return this.prisma.subscriptionMealRecord.findMany({
      where: { subscriptionId },
      include: { dailyMenu: true },
      orderBy: [{ serviceDate: 'asc' }, { mealSlot: 'asc' }],
    });
  }

  async skipMeal(
    customerId: string,
    subscriptionId: string,
    mealId: string,
    dto: SkipMealDto,
  ) {
    const sub = await this.prisma.customerSubscription.findFirst({
      where: { id: subscriptionId, customerId },
      include: { plan: true },
    });
    if (!sub) throw new NotFoundException('Subscription not found.');
    if (sub.status !== SubscriptionStatus.ACTIVE) {
      throw new UnprocessableEntityException('Only ACTIVE subscriptions can skip meals.');
    }

    const meal = await this.prisma.subscriptionMealRecord.findFirst({
      where: { id: mealId, subscriptionId },
    });
    if (!meal) throw new NotFoundException('Scheduled meal not found.');

    if (meal.status === SubscriptionMealStatus.SKIPPED) {
      throw new ConflictException('This meal has already been skipped.');
    }
    if (meal.status !== SubscriptionMealStatus.SCHEDULED) {
      throw new UnprocessableEntityException(
        `Meal in status "${meal.status}" cannot be skipped.`,
      );
    }

    // Strict server-time cutoff enforcement!
    const slotTime = new Date(meal.serviceDate);
    slotTime.setUTCHours(DEFAULT_SLOT_HOURS_UTC[meal.mealSlot] ?? 7, 0, 0, 0);
    const cutoffMs = slotTime.getTime() - sub.plan.skipCutoffMinutes * 60_000;
    if (Date.now() >= cutoffMs) {
      throw new UnprocessableEntityException(
        'Skip cutoff time for this meal has already passed.',
      );
    }

    if (sub.mealsSkipped >= sub.maxSkipMeals) {
      throw new UnprocessableEntityException(
        `Maximum skip limit (${sub.maxSkipMeals}) has been reached for this plan.`,
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const skippedMeal = await tx.subscriptionMealRecord.update({
        where: { id: meal.id },
        data: {
          status: SubscriptionMealStatus.SKIPPED,
          skipReason: dto.reason?.trim() ?? 'Skipped by customer',
          skippedAt: new Date(),
        },
      });

      const nextEndDate = new Date(sub.endDate);
      if (sub.plan.extendOnSkip) {
        nextEndDate.setUTCDate(nextEndDate.getUTCDate() + 1);
      }

      const updatedSub = await tx.customerSubscription.update({
        where: { id: sub.id },
        data: {
          mealsSkipped: { increment: 1 },
          ...(sub.plan.extendOnSkip ? { endDate: nextEndDate } : {}),
        },
      });

      return { meal: skippedMeal, endDate: updatedSub.endDate, extended: sub.plan.extendOnSkip };
    });

    await this.notifications.createEvent({
      userId: customerId,
      title: 'Meal Skipped',
      body: `Skipped ${meal.mealSlot} on ${meal.serviceDate.toISOString().split('T')[0]}.`,
      type: 'SUBSCRIPTION_MEAL_SKIPPED',
      data: { subscriptionId, mealId },
    });

    return updated;
  }

  async pauseSubscription(
    customerId: string,
    subscriptionId: string,
    dto: PauseSubscriptionDto,
  ) {
    const sub = await this.prisma.customerSubscription.findFirst({
      where: { id: subscriptionId, customerId },
      include: { plan: true },
    });
    if (!sub) throw new NotFoundException('Subscription not found.');
    if (sub.status !== SubscriptionStatus.ACTIVE) {
      throw new UnprocessableEntityException('Only ACTIVE subscriptions can be paused.');
    }

    const from = startOfDayUtc(new Date(dto.pausedFrom));
    const until = startOfDayUtc(new Date(dto.pausedUntil));
    if (until < from) {
      throw new BadRequestException('Pause end date must be on or after start date.');
    }
    const pauseDays = Math.floor((until.getTime() - from.getTime()) / 86_400_000) + 1;
    if (pauseDays > sub.plan.maxPauseDays) {
      throw new UnprocessableEntityException(
        `Maximum allowed pause duration for this plan is ${sub.plan.maxPauseDays} days.`,
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const affected = await tx.subscriptionMealRecord.updateMany({
        where: {
          subscriptionId,
          status: SubscriptionMealStatus.SCHEDULED,
          serviceDate: { gte: from, lte: until },
        },
        data: { status: SubscriptionMealStatus.PAUSED },
      });

      await tx.subscriptionPauseHistory.create({
        data: {
          subscriptionId,
          pausedFrom: from,
          pausedUntil: until,
          reason: dto.reason?.trim(),
        },
      });

      const nextEnd = new Date(sub.endDate);
      if (sub.plan.extendOnPause) {
        nextEnd.setUTCDate(nextEnd.getUTCDate() + pauseDays);
      }

      const updated = await tx.customerSubscription.update({
        where: { id: subscriptionId },
        data: {
          status: SubscriptionStatus.PAUSED,
          pausedFrom: from,
          pausedUntil: until,
          ...(sub.plan.extendOnPause ? { endDate: nextEnd } : {}),
        },
      });

      return { subscription: updated, mealsPaused: affected.count, extended: sub.plan.extendOnPause };
    });

    await this.notifications.createEvent({
      userId: customerId,
      title: 'Subscription Paused',
      body: `Paused ${result.mealsPaused} scheduled meal(s) from ${dto.pausedFrom} to ${dto.pausedUntil}.`,
      type: 'SUBSCRIPTION_PAUSED',
      data: { subscriptionId },
    });

    return result;
  }

  async resumeSubscription(customerId: string, subscriptionId: string) {
    const sub = await this.prisma.customerSubscription.findFirst({
      where: { id: subscriptionId, customerId },
    });
    if (!sub) throw new NotFoundException('Subscription not found.');
    if (sub.status !== SubscriptionStatus.PAUSED) {
      throw new UnprocessableEntityException('Subscription is not currently paused.');
    }

    const today = startOfDayUtc(new Date());
    const result = await this.prisma.$transaction(async (tx) => {
      const restored = await tx.subscriptionMealRecord.updateMany({
        where: {
          subscriptionId,
          status: SubscriptionMealStatus.PAUSED,
          serviceDate: { gte: today },
        },
        data: { status: SubscriptionMealStatus.SCHEDULED },
      });
      await tx.subscriptionPauseHistory.updateMany({
        where: { subscriptionId, resumedAt: null },
        data: { resumedAt: new Date() },
      });
      const updated = await tx.customerSubscription.update({
        where: { id: subscriptionId },
        data: {
          status: SubscriptionStatus.ACTIVE,
          pausedFrom: null,
          pausedUntil: null,
        },
      });
      return { subscription: updated, mealsRestored: restored.count };
    });

    await this.notifications.createEvent({
      userId: customerId,
      title: 'Subscription Resumed',
      body: `Welcome back! ${result.mealsRestored} upcoming meal(s) are scheduled again.`,
      type: 'SUBSCRIPTION_RESUMED',
      data: { subscriptionId },
    });

    return result;
  }

  // ---------------------------------------------------------------------------
  // 4. Provider Dashboard, Holidays & Idempotent Daily Meal Order Generation
  // ---------------------------------------------------------------------------

  private async assertProviderOwner(userId: string, providerId: string) {
    const partner = await this.prisma.restaurantPartner.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!partner) throw new ForbiddenException('Partner profile required.');
    const provider = await this.prisma.messTiffinProvider.findFirst({
      where: { id: providerId, partnerId: partner.id },
    });
    if (!provider) throw new ForbiddenException('You do not own this provider.');
    return provider;
  }

  async getProviderDashboard(userId: string, providerId: string) {
    await this.assertProviderOwner(userId, providerId);
    const today = startOfDayUtc(new Date());

    const [activeSubs, todayMealCount, skippedTodayCount, pausedSubs] =
      await Promise.all([
        this.prisma.customerSubscription.count({
          where: { providerId, status: SubscriptionStatus.ACTIVE },
        }),
        this.prisma.subscriptionMealRecord.count({
          where: {
            providerId,
            serviceDate: today,
            status: SubscriptionMealStatus.SCHEDULED,
          },
        }),
        this.prisma.subscriptionMealRecord.count({
          where: {
            providerId,
            serviceDate: today,
            status: SubscriptionMealStatus.SKIPPED,
          },
        }),
        this.prisma.customerSubscription.count({
          where: { providerId, status: SubscriptionStatus.PAUSED },
        }),
      ]);

    return { activeSubs, pausedSubs, todayMealCount, skippedTodayCount };
  }

  async declareHoliday(
    userId: string,
    providerId: string,
    dto: DeclareHolidayDto,
  ) {
    await this.assertProviderOwner(userId, providerId);
    const holidayDate = startOfDayUtc(new Date(dto.holidayDate));

    return this.prisma.$transaction(async (tx) => {
      const holiday = await tx.providerHoliday.upsert({
        where: { providerId_holidayDate: { providerId, holidayDate } },
        update: { reason: dto.reason?.trim() },
        create: { providerId, holidayDate, reason: dto.reason?.trim() },
      });

      const affectedMeals = await tx.subscriptionMealRecord.findMany({
        where: {
          providerId,
          serviceDate: holidayDate,
          status: SubscriptionMealStatus.SCHEDULED,
        },
        include: { subscription: { select: { customerId: true } } },
      });

      await tx.subscriptionMealRecord.updateMany({
        where: {
          id: { in: affectedMeals.map((m) => m.id) },
        },
        data: { status: SubscriptionMealStatus.CANCELLED },
      });

      return { holiday, cancelledMealsCount: affectedMeals.length };
    });
  }

  /**
   * Idempotently generates DeliveryAssignment-ready records for today's
   * SCHEDULED meals where `orderId` is still null — prevents duplicate generation!
   */
  async generateDailyMealTasks(userId: string, providerId: string) {
    await this.assertProviderOwner(userId, providerId);
    const today = startOfDayUtc(new Date());

    const pendingMeals = await this.prisma.subscriptionMealRecord.findMany({
      where: {
        providerId,
        serviceDate: today,
        status: SubscriptionMealStatus.SCHEDULED,
        orderId: null,
      },
      select: { id: true, subscriptionId: true, mealSlot: true },
    });

    await this.prisma.subscriptionMealRecord.updateMany({
      where: { id: { in: pendingMeals.map((m) => m.id) } },
      data: { status: SubscriptionMealStatus.PREPARING },
    });

    return {
      serviceDate: today.toISOString().split('T')[0],
      mealsQueuedCount: pendingMeals.length,
    };
  }

  async approvePlan(adminId: string, planId: string, status: ApprovalStatus) {
    const plan = await this.prisma.subscriptionPlan.update({
      where: { id: planId },
      data: { approvalStatus: status },
    });
    await this.prisma.adminAuditLog.create({
      data: {
        adminId,
        action: `SUBSCRIPTION_PLAN_${status}`,
        entityType: 'SUBSCRIPTION_PLAN',
        entityId: planId,
      },
    });
    return plan;
  }
}
