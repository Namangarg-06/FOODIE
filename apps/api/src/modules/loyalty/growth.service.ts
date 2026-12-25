import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import {
  ApprovalStatus,
  CampaignStatus,
  OrderStatus,
  Prisma,
  ReferralStatus,
  SubscriptionStatus,
  UserRole,
} from '@biteroute/db';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateCampaignDto,
  CreateQrCodeDto,
  GrowthScenarioInputDto,
  RestaurantBenefitDto,
  UpdateCampaignStatusDto,
} from './dto/growth.dto';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

@Injectable()
export class GrowthService {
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
  // 1. Marketing Campaign Management (Paid campaigns require admin approval!)
  // ---------------------------------------------------------------------------

  listCampaigns() {
    return this.prisma.marketingCampaign.findMany({
      include: {
        qrCodes: {
          select: { id: true, code: true, scanCount: true, orderCount: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createCampaign(adminId: string, dto: CreateCampaignDto) {
    const start = new Date(dto.startDate);
    const end = new Date(dto.endDate);
    if (end <= start) {
      throw new BadRequestException('Campaign endDate must be after startDate.');
    }

    const requiresApproval = dto.isPaid || dto.budgetInr > 0;
    const campaign = await this.prisma.marketingCampaign.create({
      data: {
        name: dto.name.trim(),
        objective: dto.objective.trim(),
        campaignType: dto.campaignType,
        targetSegment: dto.targetSegment.trim(),
        channel: dto.channel.trim(),
        startDate: start,
        endDate: end,
        budgetInr: dto.budgetInr,
        isPaid: requiresApproval,
        discountCode: dto.discountCode?.trim().toUpperCase() || null,
        referralRewardInr: dto.referralRewardInr ?? null,
        status: requiresApproval
          ? CampaignStatus.PENDING_APPROVAL
          : CampaignStatus.DRAFT,
        createdBy: adminId,
      },
    });

    await this.logAudit(
      adminId,
      'MARKETING_CAMPAIGN_CREATED',
      'MarketingCampaign',
      campaign.id,
      { isPaid: campaign.isPaid, budgetInr: dto.budgetInr, status: campaign.status },
    );
    return campaign;
  }

  async updateCampaignStatus(
    adminId: string,
    campaignId: string,
    dto: UpdateCampaignStatusDto,
  ) {
    const existing = await this.prisma.marketingCampaign.findUnique({
      where: { id: campaignId },
    });
    if (!existing) throw new NotFoundException('Marketing campaign not found.');

    const isActivatingPaid =
      dto.status === CampaignStatus.ACTIVE &&
      (existing.isPaid || Number(existing.budgetInr) > 0);

    if (isActivatingPaid && !dto.confirmApproval) {
      throw new BadRequestException(
        'Paid campaigns require explicit authorized admin approval (confirmApproval: true) before going ACTIVE.',
      );
    }

    const updated = await this.prisma.marketingCampaign.update({
      where: { id: campaignId },
      data: {
        status: dto.status,
        approvedBy: isActivatingPaid ? adminId : existing.approvedBy,
        approvedAt: isActivatingPaid ? new Date() : existing.approvedAt,
      },
    });

    await this.logAudit(
      adminId,
      'MARKETING_CAMPAIGN_STATUS_CHANGED',
      'MarketingCampaign',
      campaignId,
      { from: existing.status, to: dto.status },
    );
    return updated;
  }

  // ---------------------------------------------------------------------------
  // 2. Restaurant QR Marketing Codes (Scans strictly separated from Orders!)
  // ---------------------------------------------------------------------------

  listQrCodes() {
    return this.prisma.restaurantQrCode.findMany({
      include: {
        campaign: { select: { id: true, name: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createQrCode(adminId: string, dto: CreateQrCodeDto) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: dto.restaurantId },
      select: { id: true, name: true },
    });
    if (!restaurant) throw new NotFoundException('Restaurant not found.');

    const code = `QR${randomBytes(4).toString('hex').toUpperCase()}`;
    const qr = await this.prisma.restaurantQrCode.create({
      data: {
        restaurantId: dto.restaurantId,
        code,
        label: dto.label.trim(),
        targetType: dto.targetType,
        targetUrl: dto.targetUrl.trim(),
        campaignId: dto.campaignId ?? null,
      },
    });

    await this.logAudit(adminId, 'RESTAURANT_QR_CREATED', 'RestaurantQrCode', qr.id, {
      restaurantId: dto.restaurantId,
      code,
    });
    return qr;
  }

  async recordQrScan(rawCode: string) {
    const code = rawCode.trim().toUpperCase();
    const qr = await this.prisma.restaurantQrCode.findUnique({ where: { code } });
    if (!qr || !qr.isActive) {
      throw new NotFoundException('Active QR code not found.');
    }

    // IMPORTANT: Increments scanCount ONLY — never claim a QR scan is a completed order!
    const updated = await this.prisma.restaurantQrCode.update({
      where: { id: qr.id },
      data: { scanCount: { increment: 1 } },
    });
    return {
      code: updated.code,
      targetType: updated.targetType,
      targetUrl: updated.targetUrl,
      scanCount: updated.scanCount,
      orderCount: updated.orderCount,
      note: 'Scan recorded separately from completed orders.',
    };
  }

  async getQrTarget(rawCode: string) {
    const code = rawCode.trim().toUpperCase();
    const qr = await this.prisma.restaurantQrCode.findUnique({ where: { code } });
    if (!qr || !qr.isActive) {
      throw new NotFoundException('Active QR code not found.');
    }
    return {
      code: qr.code,
      label: qr.label,
      targetType: qr.targetType,
      targetUrl: qr.targetUrl,
    };
  }

  // ---------------------------------------------------------------------------
  // 3. Strictly Separated Growth Funnel Analytics (Real DB Data Only!)
  // ---------------------------------------------------------------------------

  async getGrowthAnalytics() {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86_400_000);

    const [
      qrAgg,
      registrations,
      customerGroups,
      activeCustomers30dRows,
      activeSubscribers,
      activeRestaurants,
      totalReferralSignups,
      rewardedReferrals,
      deliveredAgg,
      campaignsCount,
      activeCampaignsCount,
    ] = await Promise.all([
      this.prisma.restaurantQrCode.aggregate({
        _sum: { scanCount: true, orderCount: true },
      }),
      this.prisma.user.count({ where: { role: UserRole.CUSTOMER, deletedAt: null } }),
      this.prisma.order.groupBy({
        by: ['customerId'],
        where: { status: OrderStatus.DELIVERED },
        _count: { id: true },
      }),
      this.prisma.order.findMany({
        where: { status: OrderStatus.DELIVERED, deliveredAt: { gte: thirtyDaysAgo } },
        select: { customerId: true },
        distinct: ['customerId'],
      }),
      this.prisma.customerSubscription.count({
        where: { status: SubscriptionStatus.ACTIVE },
      }),
      this.prisma.restaurant.count({
        where: { approvalStatus: ApprovalStatus.APPROVED, isActive: true, deletedAt: null },
      }),
      this.prisma.referral.count(),
      this.prisma.referral.count({ where: { status: ReferralStatus.REWARDED } }),
      this.prisma.order.aggregate({
        where: { status: OrderStatus.DELIVERED },
        _avg: { totalAmount: true },
        _count: { id: true },
      }),
      this.prisma.marketingCampaign.count(),
      this.prisma.marketingCampaign.count({ where: { status: CampaignStatus.ACTIVE } }),
    ]);

    const customersWithFirstOrder = customerGroups.length;
    const repeatCustomers = customerGroups.filter((g) => g._count.id >= 2).length;

    return {
      dataSource: 'LIVE_DATABASE',
      generatedAt: new Date().toISOString(),
      funnel: {
        appDownloads: null,
        appDownloadsNote:
          'Not stored in PostgreSQL — export from Google Play Console / App Store Connect.',
        qrScans: qrAgg._sum.scanCount ?? 0,
        qrAttributedCompletedOrders: qrAgg._sum.orderCount ?? 0,
        registrations,
        customersWithFirstOrder,
        repeatCustomers,
        activeCustomers30d: activeCustomers30dRows.length,
        activeSubscribers,
      },
      referrals: {
        totalReferralSignups,
        rewardedReferrals,
        referralConversionPercent:
          totalReferralSignups > 0
            ? round2((rewardedReferrals / totalReferralSignups) * 100)
            : 0,
      },
      restaurants: {
        activeApprovedRestaurants: activeRestaurants,
      },
      orders: {
        totalDeliveredOrders: deliveredAgg._count.id,
        avgOrderValue: deliveredAgg._avg.totalAmount
          ? round2(Number(deliveredAgg._avg.totalAmount))
          : 0,
      },
      campaigns: {
        totalCampaigns: campaignsCount,
        activeCampaigns: activeCampaignsCount,
      },
      disclaimer:
        'Funnel stages (scans, downloads, registrations, paid/delivered orders) are strictly separated and never merged into a single metric.',
    };
  }

  // ---------------------------------------------------------------------------
  // 4. Restaurant Benefit Calculator (No guaranteed sales promises!)
  // ---------------------------------------------------------------------------

  calculateRestaurantBenefit(dto: RestaurantBenefitDto) {
    const monthlyGrossFoodSales = round2(dto.monthlyOrders * dto.avgOrderValue);
    const biterouteCommission = round2(
      (monthlyGrossFoodSales * dto.biterouteCommissionPercent) / 100,
    );
    const otherCommission = round2(
      (monthlyGrossFoodSales * dto.otherPlatformCommissionPercent) / 100,
    );
    const estimatedMonthlyDifference = round2(otherCommission - biterouteCommission);

    return {
      monthlyGrossFoodSales,
      biterouteCommission,
      otherPlatformCommission: otherCommission,
      estimatedMonthlyDifference,
      disclaimer:
        'Illustrative commission comparison only using your entered inputs. Does NOT guarantee order volume or sales.',
    };
  }

  // ---------------------------------------------------------------------------
  // 5. Business Growth Scenario Calculator (Assumptions strictly labeled!)
  // ---------------------------------------------------------------------------

  calculateGrowthScenario(dto: GrowthScenarioInputDto) {
    const gov = round2(dto.monthlyOrders * dto.avgOrderValue);
    const commissionRevenue = round2((gov * dto.commissionPercent) / 100);
    const deliveryRevenue = round2(dto.monthlyOrders * dto.avgDeliveryRevenuePerOrder);
    const riderCost = round2(dto.monthlyOrders * dto.avgRiderCostPerOrder);
    const promoCost = round2(dto.monthlyOrders * dto.avgPromoCostPerOrder);
    const gatewayCost = round2(
      ((gov + deliveryRevenue - promoCost) * dto.gatewayFeePercent) / 100,
    );
    const totalContribution = round2(
      commissionRevenue +
        deliveryRevenue +
        dto.subscriptionMonthlyNetRevenue -
        riderCost -
        promoCost -
        Math.max(0, gatewayCost),
    );
    const contributionPerOrder =
      dto.monthlyOrders > 0 ? round2(totalContribution / dto.monthlyOrders) : 0;
    const cacInr =
      dto.assumedNewCustomers > 0
        ? round2(dto.monthlyMarketingSpend / dto.assumedNewCustomers)
        : null;
    const netProfitOrBurn = round2(
      totalContribution - dto.fixedMonthlyOperatingCost - dto.monthlyMarketingSpend,
    );
    const breakEvenOrders =
      contributionPerOrder > 0
        ? Math.ceil(
            (dto.fixedMonthlyOperatingCost + dto.monthlyMarketingSpend) /
              contributionPerOrder,
          )
        : null;

    return {
      label: 'ASSUMPTIONS_ONLY',
      grossOrderValueNotRevenue: gov,
      commissionRevenue,
      deliveryRevenue,
      subscriptionMonthlyNetRevenue: round2(dto.subscriptionMonthlyNetRevenue),
      riderCost,
      promoCost,
      gatewayCost: Math.max(0, gatewayCost),
      totalContribution,
      contributionPerOrder,
      estimatedCacInr: cacInr,
      netMonthlyProfitOrBurn: netProfitOrBurn,
      breakEvenMonthlyOrders: breakEvenOrders,
    };
  }
}
