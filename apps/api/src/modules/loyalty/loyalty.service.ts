import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import {
  OrderStatus,
  ReferralStatus,
  RewardCategory,
  RewardEntryType,
  SubscriptionStatus,
  UserRole,
} from '@biteroute/db';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class LoyaltyService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------------------
  // 1. Referral Code & Abuse-Protected Referral Tracking
  // ---------------------------------------------------------------------------

  async getOrCreateReferralCode(userId: string) {
    const existing = await this.prisma.referralCode.findUnique({
      where: { userId },
    });
    if (existing) return existing;

    const code = `BR${randomBytes(3).toString('hex').toUpperCase()}`;
    return this.prisma.referralCode.create({
      data: { userId, code },
    });
  }

  async applyReferralCode(refereeUserId: string, rawCode: string) {
    const code = rawCode.trim().toUpperCase();
    const refCode = await this.prisma.referralCode.findUnique({
      where: { code },
    });
    if (!refCode) {
      throw new NotFoundException('Invalid referral code.');
    }
    // Block self-referrals!
    if (refCode.userId === refereeUserId) {
      throw new BadRequestException('You cannot use your own referral code.');
    }

    const existing = await this.prisma.referral.findUnique({
      where: { refereeUserId },
    });
    if (existing) {
      throw new ConflictException('A referral code has already been applied to your account.');
    }

    return this.prisma.referral.create({
      data: {
        referrerUserId: refCode.userId,
        refereeUserId,
        codeUsed: code,
        status: ReferralStatus.PENDING,
      },
    });
  }

  listMyReferrals(userId: string) {
    return this.prisma.referral.findMany({
      where: { referrerUserId: userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Non-Cashable Reward Credits Wallet & Idempotent Ledger
  //    (Customers can NEVER modify their own balance directly!)
  // ---------------------------------------------------------------------------

  async getMyWallet(userId: string) {
    const wallet = await this.prisma.rewardWallet.upsert({
      where: { userId },
      update: {},
      create: { userId },
      include: {
        transactions: { orderBy: { createdAt: 'desc' }, take: 50 },
      },
    });
    return {
      ...wallet,
      isWithdrawableCash: false,
      note: 'BiteRoute reward credits are promotional discounts only and cannot be withdrawn as cash or mixed with Razorpay settlements.',
    };
  }

  async creditRewardIdempotent(params: {
    userId: string;
    amount: number;
    category: RewardCategory;
    idempotencyKey: string;
    description: string;
    expiresInDays?: number;
  }) {
    if (params.amount <= 0) {
      throw new BadRequestException('Reward credit amount must be positive.');
    }

    const existingTx = await this.prisma.rewardTransaction.findUnique({
      where: { idempotencyKey: params.idempotencyKey },
    });
    if (existingTx) {
      return { duplicate: true, transaction: existingTx };
    }

    return this.prisma.$transaction(async (tx) => {
      const wallet = await tx.rewardWallet.upsert({
        where: { userId: params.userId },
        update: {},
        create: { userId: params.userId },
      });

      const newBalance = Math.round((Number(wallet.balance) + params.amount) * 100) / 100;
      await tx.rewardWallet.update({
        where: { id: wallet.id },
        data: { balance: newBalance },
      });

      const transaction = await tx.rewardTransaction.create({
        data: {
          walletId: wallet.id,
          entryType: RewardEntryType.CREDIT,
          category: params.category,
          amount: params.amount,
          balanceAfter: newBalance,
          idempotencyKey: params.idempotencyKey,
          description: params.description,
          expiresAt: params.expiresInDays
            ? new Date(Date.now() + params.expiresInDays * 86_400_000)
            : null,
        },
      });

      return { duplicate: false, transaction, balance: newBalance };
    });
  }

  // ---------------------------------------------------------------------------
  // 3. Admin Marketing Analytics & Real DB Customer Segmentation (No fake data!)
  // ---------------------------------------------------------------------------

  async getAdminMarketingSummary() {
    const [
      totalCoupons,
      totalRedemptions,
      discountAgg,
      totalReferrals,
      rewardedReferrals,
      creditsIssuedAgg,
    ] = await Promise.all([
      this.prisma.coupon.count({ where: { deletedAt: null } }),
      this.prisma.couponUsage.count(),
      this.prisma.couponUsage.aggregate({ _sum: { discountApplied: true } }),
      this.prisma.referral.count(),
      this.prisma.referral.count({ where: { status: ReferralStatus.REWARDED } }),
      this.prisma.rewardTransaction.aggregate({
        where: { entryType: RewardEntryType.CREDIT },
        _sum: { amount: true },
      }),
    ]);

    return {
      totalCoupons,
      totalRedemptions,
      totalDiscountAmount: Number(discountAgg._sum.discountApplied ?? 0),
      totalReferrals,
      rewardedReferrals,
      totalRewardCreditsIssued: Number(creditsIssuedAgg._sum.amount ?? 0),
    };
  }

  async getCustomerSegments() {
    const now = Date.now();
    const sevenDaysAgo = new Date(now - 7 * 86_400_000);
    const thirtyDaysAgo = new Date(now - 30 * 86_400_000);

    const [
      newCustomers,
      activeCustomers,
      inactiveCustomers,
      subscriptionCustomers,
      frequentOrdersGrouped,
    ] = await Promise.all([
      this.prisma.user.count({
        where: { role: UserRole.CUSTOMER, createdAt: { gte: sevenDaysAgo } },
      }),
      this.prisma.user.count({
        where: {
          role: UserRole.CUSTOMER,
          orders: { some: { createdAt: { gte: thirtyDaysAgo } } },
        },
      }),
      this.prisma.user.count({
        where: {
          role: UserRole.CUSTOMER,
          orders: { none: { createdAt: { gte: thirtyDaysAgo } } },
        },
      }),
      this.prisma.customerSubscription.count({
        where: { status: SubscriptionStatus.ACTIVE },
      }),
      this.prisma.order.groupBy({
        by: ['customerId'],
        where: { status: OrderStatus.DELIVERED },
        _count: { _all: true },
      }),
    ]);

    const frequentCustomers = frequentOrdersGrouped.filter(
      (row) => row._count._all >= 5,
    ).length;

    return {
      generatedFromLiveDb: true,
      segments: {
        newCustomersLast7d: newCustomers,
        activeCustomersLast30d: activeCustomers,
        inactiveCustomersOver30d: inactiveCustomers,
        frequentCustomers5PlusOrders: frequentCustomers,
        activeSubscriptionCustomers: subscriptionCustomers,
      },
    };
  }
}
