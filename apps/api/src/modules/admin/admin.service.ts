import { Injectable, NotFoundException } from '@nestjs/common';
import {
  ApprovalStatus,
  DocumentStatus,
  OrderStatus,
  Prisma,
  SubscriptionStatus,
  UserRole,
} from '@biteroute/db';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateAdminCouponDto,
  CreateBannerDto,
  ReviewDocumentDto,
  UpdateApprovalDto,
  UpdateTicketDto,
} from './dto/admin.dto';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

@Injectable()
export class AdminService {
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
  // Overview KPIs & Commission Revenue Separation (NEVER counts GOV as revenue!)
  // ---------------------------------------------------------------------------

  async getDashboard() {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      customersCount,
      restaurantsCount,
      deliveryPartnersCount,
      totalOrders,
      todayOrders,
      completedOrders,
      cancelledOrders,
      pendingRestaurantApprovals,
      pendingRiderApprovals,
      activeSubscriptions,
      deliveredRows,
      ordersByStatus,
    ] = await Promise.all([
      this.prisma.user.count({ where: { role: UserRole.CUSTOMER, deletedAt: null } }),
      this.prisma.restaurant.count({ where: { deletedAt: null } }),
      this.prisma.deliveryPartner.count(),
      this.prisma.order.count(),
      this.prisma.order.count({ where: { createdAt: { gte: startOfToday } } }),
      this.prisma.order.count({ where: { status: OrderStatus.DELIVERED } }),
      this.prisma.order.count({
        where: { status: { in: [OrderStatus.CANCELLED, OrderStatus.REJECTED] } },
      }),
      this.prisma.restaurantPartner.count({
        where: {
          approvalStatus: { in: [ApprovalStatus.PENDING, ApprovalStatus.UNDER_REVIEW] },
        },
      }),
      this.prisma.deliveryPartner.count({
        where: {
          approvalStatus: { in: [ApprovalStatus.PENDING, ApprovalStatus.UNDER_REVIEW] },
        },
      }),
      this.prisma.customerSubscription.count({
        where: { status: SubscriptionStatus.ACTIVE },
      }),
      this.prisma.order.findMany({
        where: { status: OrderStatus.DELIVERED },
        select: {
          totalAmount: true,
          subtotal: true,
          deliveryFee: true,
          platformFee: true,
          restaurant: { select: { commissionPercent: true } },
        },
      }),
      this.prisma.order.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
    ]);

    let grossOrderValue = 0;
    let deliveryCharges = 0;
    let platformFees = 0;
    let commissionEarned = 0;

    for (const o of deliveredRows) {
      grossOrderValue += Number(o.totalAmount);
      deliveryCharges += Number(o.deliveryFee);
      platformFees += Number(o.platformFee);
      const subtotal = Number(o.subtotal);
      const pct = Number(o.restaurant.commissionPercent);
      commissionEarned += (subtotal * pct) / 100;
    }

    const platformRevenue = round2(commissionEarned + platformFees);
    const restaurantPayable = round2(
      Math.max(0, grossOrderValue - deliveryCharges - platformRevenue),
    );

    return {
      customersCount,
      restaurantsCount,
      deliveryPartnersCount,
      totalOrders,
      todayOrders,
      completedOrders,
      cancelledOrders,
      pendingRestaurantApprovals,
      pendingRiderApprovals,
      activeSubscriptions,
      financials: {
        grossOrderValue: round2(grossOrderValue),
        restaurantPayable,
        deliveryCharges: round2(deliveryCharges),
        commissionEarned: round2(commissionEarned),
        platformFees: round2(platformFees),
        platformRevenue,
      },
      orderStatusDistribution: ordersByStatus.map((row) => ({
        status: row.status,
        count: row._count._all,
      })),
    };
  }

  // ---------------------------------------------------------------------------
  // Customers
  // ---------------------------------------------------------------------------

  listCustomers(search?: string) {
    const q = search?.trim();
    return this.prisma.user.findMany({
      where: {
        role: UserRole.CUSTOMER,
        deletedAt: null,
        ...(q
          ? {
              OR: [
                { fullName: { contains: q, mode: 'insensitive' } },
                { email: { contains: q, mode: 'insensitive' } },
                { phone: { contains: q } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
        _count: { select: { orders: true, customerSubscriptions: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async setUserActive(adminId: string, userId: string, isActive: boolean) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { isActive },
      select: { id: true, fullName: true, isActive: true, role: true },
    });
    await this.logAudit(
      adminId,
      isActive ? 'USER_REACTIVATED' : 'USER_SUSPENDED',
      'USER',
      userId,
      { role: user.role },
    );
    return user;
  }

  // ---------------------------------------------------------------------------
  // Restaurants, Partners, Riders & Documents
  // ---------------------------------------------------------------------------

  listRestaurants() {
    return this.prisma.restaurant.findMany({
      where: { deletedAt: null },
      include: {
        partner: {
          select: { id: true, businessName: true, approvalStatus: true },
        },
        _count: { select: { orders: true, menuItems: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async updateRestaurantApproval(
    adminId: string,
    restaurantId: string,
    dto: UpdateApprovalDto,
  ) {
    const existing = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: { approvalStatus: true },
    });
    const updated = await this.prisma.restaurant.update({
      where: { id: restaurantId },
      data: {
        approvalStatus: dto.status,
        isActive: dto.status === ApprovalStatus.APPROVED,
      },
    });
    await this.prisma.verificationHistory.create({
      data: {
        entityType: 'RESTAURANT',
        entityId: restaurantId,
        fromStatus: existing?.approvalStatus,
        toStatus: dto.status,
        actorId: adminId,
        note: dto.rejectionReason,
      },
    });
    await this.logAudit(adminId, `RESTAURANT_${dto.status}`, 'RESTAURANT', restaurantId, {
      rejectionReason: dto.rejectionReason,
    });
    return updated;
  }

  getRestaurantMenu(restaurantId: string) {
    return this.prisma.foodCategory.findMany({
      where: { restaurantId },
      orderBy: { sortOrder: 'asc' },
      include: {
        menuItems: {
          where: { deletedAt: null },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
  }

  async moderateMenuItem(
    adminId: string,
    itemId: string,
    remove: boolean,
    reason?: string,
  ) {
    const updated = await this.prisma.menuItem.update({
      where: { id: itemId },
      data: { isRemovedByAdmin: remove, isAvailable: remove ? false : true },
    });
    await this.logAudit(
      adminId,
      remove ? 'MENU_ITEM_REMOVED' : 'MENU_ITEM_RESTORED',
      'MENU_ITEM',
      itemId,
      { reason },
    );
    return updated;
  }

  async updateRestaurantCommission(
    adminId: string,
    restaurantId: string,
    commissionPercent: number,
  ) {
    const updated = await this.prisma.restaurant.update({
      where: { id: restaurantId },
      data: { commissionPercent },
      select: { id: true, name: true, commissionPercent: true },
    });
    await this.logAudit(adminId, 'COMMISSION_UPDATED', 'RESTAURANT', restaurantId, {
      commissionPercent,
    });
    return updated;
  }

  listPendingPartners() {
    return this.prisma.restaurantPartner.findMany({
      where: {
        approvalStatus: { in: [ApprovalStatus.PENDING, ApprovalStatus.UNDER_REVIEW] },
      },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true } },
        documents: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async updatePartnerApproval(
    adminId: string,
    partnerId: string,
    dto: UpdateApprovalDto,
  ) {
    const updated = await this.prisma.restaurantPartner.update({
      where: { id: partnerId },
      data: {
        approvalStatus: dto.status,
        rejectionReason: dto.status === ApprovalStatus.REJECTED ? dto.rejectionReason : null,
        verifiedAt: dto.status === ApprovalStatus.APPROVED ? new Date() : null,
      },
    });
    await this.logAudit(adminId, `PARTNER_${dto.status}`, 'RESTAURANT_PARTNER', partnerId, {
      rejectionReason: dto.rejectionReason,
    });
    return updated;
  }

  listAllDeliveryPartners() {
    return this.prisma.deliveryPartner.findMany({
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            phoneVerifiedAt: true,
          },
        },
        documents: { orderBy: { createdAt: 'desc' } },
        _count: { select: { assignments: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  listPendingDeliveryPartners() {
    return this.prisma.deliveryPartner.findMany({
      where: {
        approvalStatus: { in: [ApprovalStatus.PENDING, ApprovalStatus.UNDER_REVIEW] },
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            phoneVerifiedAt: true,
          },
        },
        documents: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async updateDeliveryPartnerApproval(
    adminId: string,
    partnerId: string,
    dto: UpdateApprovalDto,
  ) {
    const updated = await this.prisma.deliveryPartner.update({
      where: { id: partnerId },
      data: {
        approvalStatus: dto.status,
        rejectionReason: dto.status === ApprovalStatus.REJECTED ? dto.rejectionReason : null,
        ...(dto.status !== ApprovalStatus.APPROVED ? { isOnline: false } : {}),
      },
    });
    await this.logAudit(
      adminId,
      `DELIVERY_PARTNER_${dto.status}`,
      'DELIVERY_PARTNER',
      partnerId,
      { rejectionReason: dto.rejectionReason },
    );
    return updated;
  }

  async reviewDocument(
    adminId: string,
    documentId: string,
    dto: ReviewDocumentDto,
  ) {
    const updated = await this.prisma.partnerDocument.update({
      where: { id: documentId },
      data: {
        status: dto.status,
        rejectionReason: dto.status === DocumentStatus.REJECTED ? dto.rejectionReason : null,
        verifiedByUserId: adminId,
        verifiedAt: dto.status === DocumentStatus.VERIFIED ? new Date() : null,
      },
    });
    await this.logAudit(adminId, `DOCUMENT_${dto.status}`, 'PARTNER_DOCUMENT', documentId, {
      rejectionReason: dto.rejectionReason,
    });
    return updated;
  }

  // ---------------------------------------------------------------------------
  // Orders, Payments & Subscriptions
  // ---------------------------------------------------------------------------

  listOrders(status?: OrderStatus) {
    return this.prisma.order.findMany({
      where: { ...(status ? { status } : {}) },
      include: {
        customer: { select: { id: true, fullName: true } },
        restaurant: { select: { id: true, name: true, commissionPercent: true } },
        payment: { select: { status: true, provider: true, method: true } },
        deliveryAssignment: {
          select: {
            status: true,
            deliveryPartner: {
              select: { user: { select: { fullName: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  listPayments() {
    return this.prisma.payment.findMany({
      select: {
        id: true,
        orderId: true,
        subscriptionId: true,
        provider: true,
        providerOrderId: true,
        providerPaymentId: true,
        amount: true,
        currency: true,
        status: true,
        method: true,
        signatureVerified: true,
        capturedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async listSubscriptionsOverview() {
    const [providers, subscriptions] = await Promise.all([
      this.prisma.messTiffinProvider.findMany({
        where: { deletedAt: null },
        include: {
          partner: { select: { businessName: true } },
          _count: { select: { mealPlans: true, customerSubscriptions: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.customerSubscription.findMany({
        include: {
          customer: { select: { fullName: true } },
          provider: { select: { name: true } },
          plan: { select: { name: true, durationType: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);
    return { providers, subscriptions };
  }

  async updateMessApproval(
    adminId: string,
    providerId: string,
    dto: UpdateApprovalDto,
  ) {
    const updated = await this.prisma.messTiffinProvider.update({
      where: { id: providerId },
      data: {
        approvalStatus: dto.status,
        isActive: dto.status === ApprovalStatus.APPROVED,
      },
    });
    await this.logAudit(
      adminId,
      `MESS_PROVIDER_${dto.status}`,
      'MESS_PROVIDER',
      providerId,
    );
    return updated;
  }

  // ---------------------------------------------------------------------------
  // Coupons, Banners, Support, Settings & Audit Logs
  // ---------------------------------------------------------------------------

  listCoupons() {
    return this.prisma.coupon.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { usages: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createCoupon(adminId: string, dto: CreateAdminCouponDto) {
    const coupon = await this.prisma.coupon.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        title: dto.title.trim(),
        description: dto.description?.trim(),
        discountType: dto.discountType,
        discountValue: dto.discountValue,
        maxDiscount: dto.maxDiscount,
        minOrderAmount: dto.minOrderAmount ?? 0,
        scope: dto.scope,
        startsAt: new Date(dto.startsAt),
        endsAt: new Date(dto.endsAt),
        totalLimit: dto.totalLimit,
        perUserLimit: dto.perUserLimit ?? 1,
        isActive: true,
      },
    });
    await this.logAudit(adminId, 'COUPON_CREATED', 'COUPON', coupon.id, {
      code: coupon.code,
    });
    return coupon;
  }

  async toggleCoupon(adminId: string, couponId: string, isActive: boolean) {
    const coupon = await this.prisma.coupon.update({
      where: { id: couponId },
      data: { isActive },
    });
    await this.logAudit(
      adminId,
      isActive ? 'COUPON_ACTIVATED' : 'COUPON_DEACTIVATED',
      'COUPON',
      couponId,
    );
    return coupon;
  }

  listBanners() {
    return this.prisma.homepageBanner.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async createBanner(adminId: string, dto: CreateBannerDto) {
    const banner = await this.prisma.homepageBanner.create({
      data: {
        title: dto.title.trim(),
        subtitle: dto.subtitle?.trim(),
        imageUrl: dto.imageUrl,
        actionRoute: dto.actionRoute?.trim(),
        sortOrder: dto.sortOrder ?? 0,
      },
    });
    await this.logAudit(adminId, 'BANNER_CREATED', 'BANNER', banner.id);
    return banner;
  }

  listTickets() {
    return this.prisma.supportTicket.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async updateTicket(adminId: string, ticketId: string, dto: UpdateTicketDto) {
    const existing = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });
    if (!existing) throw new NotFoundException('Ticket not found.');
    const updated = await this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        status: dto.status,
        resolutionNote: dto.resolutionNote?.trim(),
        assignedToId: adminId,
      },
    });
    await this.logAudit(adminId, `TICKET_${dto.status}`, 'SUPPORT_TICKET', ticketId);
    return updated;
  }

  listSettings() {
    return this.prisma.platformSetting.findMany({ orderBy: { key: 'asc' } });
  }

  async upsertSetting(
    adminId: string,
    key: string,
    value: unknown,
    description?: string,
  ) {
    const setting = await this.prisma.platformSetting.upsert({
      where: { key },
      update: {
        value: value as Prisma.InputJsonValue,
        description,
        updatedBy: adminId,
      },
      create: {
        key,
        value: value as Prisma.InputJsonValue,
        description,
        updatedBy: adminId,
      },
    });
    await this.logAudit(adminId, 'SETTING_UPDATED', 'PLATFORM_SETTING', key);
    return setting;
  }

  listAuditLogs() {
    return this.prisma.adminAuditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
