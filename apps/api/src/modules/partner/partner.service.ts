import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApprovalStatus,
  DeliveryStatus,
  DocumentStatus,
  OrderStatus,
  PartnerDocumentType,
  PayoutStatus,
} from '@biteroute/db';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  AcceptOrderDto,
  CreateCategoryDto,
  CreateCustomizationGroupDto,
  CreateMealPlanDto,
  CreateMenuItemDto,
  CreateMessProviderDto,
  CreatePartnerOfferDto,
  CreateRestaurantDto,
  CreateSubscriptionPlanDto,
  RejectOrderDto,
  SubmitPartnerDocumentDto,
  UpdateBankDetailsDto,
  UpdateCategoryDto,
  UpdateMenuItemDto,
  UpdatePartnerProfileDto,
  UpdateRestaurantDto,
  UpsertDailyMenuDto,
} from './dto/partner.dto';

const ALLOWED_PARTNER_DOCS: PartnerDocumentType[] = [
  PartnerDocumentType.FSSAI,
  PartnerDocumentType.GST,
  PartnerDocumentType.PAN,
  PartnerDocumentType.SHOP_LICENSE,
  PartnerDocumentType.BANK_PROOF,
];

const PARTNER_ALLOWED_TRANSITIONS: Record<string, OrderStatus[]> = {
  [OrderStatus.ACCEPTED]: [OrderStatus.PREPARING],
  [OrderStatus.PREPARING]: [OrderStatus.READY_FOR_PICKUP],
  [OrderStatus.READY_FOR_PICKUP]: [OrderStatus.PICKED_UP],
};

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') +
    '-' +
    Math.floor(1000 + Math.random() * 9000)
  );
}

function maskAccountNumber(num?: string | null): string | null {
  if (!num) return null;
  if (num.length <= 4) return '****';
  return `${'*'.repeat(num.length - 4)}${num.slice(-4)}`;
}

@Injectable()
export class PartnerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  private async getPartnerOrThrow(userId: string) {
    const partner = await this.prisma.restaurantPartner.findUnique({
      where: { userId },
    });
    if (!partner) {
      throw new NotFoundException('Restaurant partner profile not found.');
    }
    return partner;
  }

  private async assertRestaurantOwner(userId: string, restaurantId: string) {
    const partner = await this.getPartnerOrThrow(userId);
    const restaurant = await this.prisma.restaurant.findFirst({
      where: { id: restaurantId, partnerId: partner.id, deletedAt: null },
      include: { branches: true },
    });
    if (!restaurant) {
      throw new ForbiddenException('You do not own this restaurant.');
    }
    return { partner, restaurant };
  }

  private async assertMessOwner(userId: string, providerId: string) {
    const partner = await this.getPartnerOrThrow(userId);
    const provider = await this.prisma.messTiffinProvider.findFirst({
      where: { id: providerId, partnerId: partner.id, deletedAt: null },
    });
    if (!provider) {
      throw new ForbiddenException('You do not own this mess/tiffin provider.');
    }
    return { partner, provider };
  }

  // ---------------------------------------------------------------------------
  // Profile, Bank Details & Documents
  // ---------------------------------------------------------------------------

  async getProfile(userId: string) {
    const partner = await this.prisma.restaurantPartner.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            fullName: true,
            email: true,
            phone: true,
            isVerified: true,
            emailVerifiedAt: true,
            phoneVerifiedAt: true,
          },
        },
        restaurants: {
          where: { deletedAt: null },
          select: {
            id: true,
            name: true,
            restaurantType: true,
            approvalStatus: true,
            isActive: true,
            isTemporarilyClosed: true,
          },
        },
        messTiffinProviders: {
          where: { deletedAt: null },
          select: { id: true, name: true, approvalStatus: true, isActive: true },
        },
        documents: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!partner) {
      throw new NotFoundException('Restaurant partner profile not found.');
    }
    return {
      ...partner,
      bankAccountNumber: maskAccountNumber(partner.bankAccountNumber),
    };
  }

  async updateProfile(userId: string, dto: UpdatePartnerProfileDto) {
    const partner = await this.getPartnerOrThrow(userId);
    const complianceChanged =
      dto.ownerPanNumber !== undefined ||
      dto.gstNumber !== undefined ||
      dto.fssaiNumber !== undefined;

    const updated = await this.prisma.restaurantPartner.update({
      where: { id: partner.id },
      data: {
        ...(dto.businessName ? { businessName: dto.businessName.trim() } : {}),
        ...(dto.ownerPanNumber !== undefined
          ? { ownerPanNumber: dto.ownerPanNumber.trim().toUpperCase() }
          : {}),
        ...(dto.gstNumber !== undefined
          ? { gstNumber: dto.gstNumber.trim().toUpperCase() }
          : {}),
        ...(dto.fssaiNumber !== undefined
          ? { fssaiNumber: dto.fssaiNumber.trim() }
          : {}),
        ...(complianceChanged ? { approvalStatus: ApprovalStatus.UNDER_REVIEW } : {}),
      },
    });
    return {
      ...updated,
      bankAccountNumber: maskAccountNumber(updated.bankAccountNumber),
    };
  }

  async updateBankDetails(userId: string, dto: UpdateBankDetailsDto) {
    const partner = await this.getPartnerOrThrow(userId);
    const updated = await this.prisma.restaurantPartner.update({
      where: { id: partner.id },
      data: {
        bankAccountName: dto.bankAccountName.trim(),
        bankAccountNumber: dto.bankAccountNumber.trim(),
        bankIfscCode: dto.bankIfscCode.trim().toUpperCase(),
        bankName: dto.bankName.trim(),
        upiId: dto.upiId?.trim() ?? null,
      },
      select: {
        id: true,
        bankAccountName: true,
        bankAccountNumber: true,
        bankIfscCode: true,
        bankName: true,
        upiId: true,
        updatedAt: true,
      },
    });
    return {
      ...updated,
      bankAccountNumber: maskAccountNumber(updated.bankAccountNumber),
    };
  }

  async submitDocument(userId: string, dto: SubmitPartnerDocumentDto) {
    if (!ALLOWED_PARTNER_DOCS.includes(dto.docType)) {
      throw new BadRequestException(
        `Invalid document type for restaurant partner: ${dto.docType}`,
      );
    }
    const partner = await this.getPartnerOrThrow(userId);

    return this.prisma.$transaction(async (tx) => {
      const doc = await tx.partnerDocument.create({
        data: {
          restaurantPartnerId: partner.id,
          docType: dto.docType,
          documentNumber: dto.documentNumber?.trim(),
          fileUrl: dto.fileUrl,
          status: DocumentStatus.PENDING,
        },
      });
      await tx.restaurantPartner.update({
        where: { id: partner.id },
        data: { approvalStatus: ApprovalStatus.UNDER_REVIEW },
      });
      return doc;
    });
  }

  async listDocuments(userId: string) {
    const partner = await this.getPartnerOrThrow(userId);
    return this.prisma.partnerDocument.findMany({
      where: { restaurantPartnerId: partner.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ---------------------------------------------------------------------------
  // Dashboard Analytics & Reports (Confirmed Payouts Separated from Estimates)
  // ---------------------------------------------------------------------------

  async getDashboard(userId: string) {
    const partner = await this.getPartnerOrThrow(userId);
    const restaurants = await this.prisma.restaurant.findMany({
      where: { partnerId: partner.id, deletedAt: null },
      select: { id: true, avgRating: true, ratingCount: true, isTemporarilyClosed: true },
    });
    const restaurantIds = restaurants.map((r) => r.id);

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      todayOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      deliveredOrders,
      confirmedPayoutAgg,
    ] = await Promise.all([
      this.prisma.order.count({
        where: { restaurantId: { in: restaurantIds }, createdAt: { gte: startOfToday } },
      }),
      this.prisma.order.count({
        where: {
          restaurantId: { in: restaurantIds },
          status: { in: [OrderStatus.PLACED, OrderStatus.ACCEPTED, OrderStatus.PREPARING] },
        },
      }),
      this.prisma.order.count({
        where: { restaurantId: { in: restaurantIds }, status: OrderStatus.DELIVERED },
      }),
      this.prisma.order.count({
        where: {
          restaurantId: { in: restaurantIds },
          status: { in: [OrderStatus.CANCELLED, OrderStatus.REJECTED] },
        },
      }),
      this.prisma.order.findMany({
        where: { restaurantId: { in: restaurantIds }, status: OrderStatus.DELIVERED },
        select: { totalAmount: true },
      }),
      this.prisma.payoutSettlement.aggregate({
        where: { partnerId: partner.id, status: PayoutStatus.PAID },
        _sum: { netPayoutAmount: true },
      }),
    ]);

    const totalSales = deliveredOrders.reduce((s, o) => s + Number(o.totalAmount), 0);
    const avgOrderValue =
      deliveredOrders.length > 0 ? totalSales / deliveredOrders.length : 0;
    const totalRatingCount = restaurants.reduce((s, r) => s + r.ratingCount, 0);
    const weightedRating =
      totalRatingCount > 0
        ? restaurants.reduce((s, r) => s + Number(r.avgRating) * r.ratingCount, 0) /
          totalRatingCount
        : 0;

    return {
      approvalStatus: partner.approvalStatus,
      todayOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      estimatedGrossSales: Math.round(totalSales * 100) / 100,
      averageOrderValue: Math.round(avgOrderValue * 100) / 100,
      confirmedPayoutTotal: Number(confirmedPayoutAgg._sum.netPayoutAmount ?? 0),
      avgRating: Math.round(weightedRating * 100) / 100,
      restaurantCount: restaurants.length,
    };
  }

  async getSalesReport(userId: string, range: 'daily' | 'weekly' | 'monthly') {
    const partner = await this.getPartnerOrThrow(userId);
    const restaurants = await this.prisma.restaurant.findMany({
      where: { partnerId: partner.id, deletedAt: null },
      select: { id: true, commissionPercent: true },
    });
    const restaurantMap = new Map(
      restaurants.map((r) => [r.id, Number(r.commissionPercent)]),
    );
    const restaurantIds = restaurants.map((r) => r.id);

    const since = new Date();
    if (range === 'daily') since.setDate(since.getDate() - 1);
    else if (range === 'weekly') since.setDate(since.getDate() - 7);
    else since.setDate(since.getDate() - 30);

    const orders = await this.prisma.order.findMany({
      where: {
        restaurantId: { in: restaurantIds },
        status: OrderStatus.DELIVERED,
        createdAt: { gte: since },
      },
      select: {
        id: true,
        orderNumber: true,
        restaurantId: true,
        totalAmount: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    let grossSales = 0;
    let estimatedCommission = 0;
    const rows = orders.map((o) => {
      const amount = Number(o.totalAmount);
      const pct = restaurantMap.get(o.restaurantId) ?? 15;
      const commission = Math.round(((amount * pct) / 100) * 100) / 100;
      grossSales += amount;
      estimatedCommission += commission;
      return {
        orderId: o.id,
        orderNumber: o.orderNumber,
        grossAmount: amount,
        commissionPercent: pct,
        estimatedCommission: commission,
        estimatedNet: Math.round((amount - commission) * 100) / 100,
        createdAt: o.createdAt,
      };
    });

    return {
      range,
      isEstimateOnly: true,
      note: 'Estimated figures exclude adjustments/refunds. Confirmed payouts appear only under Settlements.',
      grossSales: Math.round(grossSales * 100) / 100,
      estimatedCommission: Math.round(estimatedCommission * 100) / 100,
      estimatedNetAfterCommission:
        Math.round((grossSales - estimatedCommission) * 100) / 100,
      orders: rows,
    };
  }

  async listPayoutSettlements(userId: string) {
    const partner = await this.getPartnerOrThrow(userId);
    return this.prisma.payoutSettlement.findMany({
      where: { partnerId: partner.id },
      orderBy: { periodEnd: 'desc' },
    });
  }

  // ---------------------------------------------------------------------------
  // Restaurants & Branches
  // ---------------------------------------------------------------------------

  async listRestaurants(userId: string) {
    const partner = await this.getPartnerOrThrow(userId);
    return this.prisma.restaurant.findMany({
      where: { partnerId: partner.id, deletedAt: null },
      include: { branches: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createRestaurant(userId: string, dto: CreateRestaurantDto) {
    const partner = await this.getPartnerOrThrow(userId);

    return this.prisma.restaurant.create({
      data: {
        partnerId: partner.id,
        name: dto.name.trim(),
        slug: slugify(dto.name),
        restaurantType: dto.restaurantType,
        description: dto.description?.trim(),
        isPureVeg: dto.isPureVeg ?? false,
        prepTimeMins: dto.prepTimeMins ?? 25,
        minimumOrderAmount: dto.minimumOrderAmount ?? 0,
        // Never auto-approve new restaurants
        approvalStatus: ApprovalStatus.PENDING,
        branches: {
          create: {
            branchName: `${dto.name.trim()} - Main`,
            addressLine: dto.addressLine.trim(),
            city: dto.city.trim(),
            state: dto.state.trim(),
            postalCode: dto.postalCode.trim(),
            latitude: dto.latitude,
            longitude: dto.longitude,
            opensAt: dto.opensAt,
            closesAt: dto.closesAt,
            isOpen: false,
            isPrimary: true,
          },
        },
      },
      include: { branches: true },
    });
  }

  async updateRestaurant(
    userId: string,
    restaurantId: string,
    dto: UpdateRestaurantDto,
  ) {
    const { restaurant } = await this.assertRestaurantOwner(userId, restaurantId);
    const primaryBranch = restaurant.branches.find((b) => b.isPrimary) ?? restaurant.branches[0];

    return this.prisma.$transaction(async (tx) => {
      await tx.restaurant.update({
        where: { id: restaurant.id },
        data: {
          ...(dto.name ? { name: dto.name.trim() } : {}),
          ...(dto.description !== undefined ? { description: dto.description.trim() } : {}),
          ...(dto.logoUrl !== undefined ? { logoUrl: dto.logoUrl } : {}),
          ...(dto.bannerUrl !== undefined ? { bannerUrl: dto.bannerUrl } : {}),
          ...(dto.isPureVeg !== undefined ? { isPureVeg: dto.isPureVeg } : {}),
          ...(dto.isDeliveryEnabled !== undefined
            ? { isDeliveryEnabled: dto.isDeliveryEnabled }
            : {}),
          ...(dto.isTemporarilyClosed !== undefined
            ? { isTemporarilyClosed: dto.isTemporarilyClosed }
            : {}),
          ...(dto.prepTimeMins !== undefined ? { prepTimeMins: dto.prepTimeMins } : {}),
          ...(dto.minimumOrderAmount !== undefined
            ? { minimumOrderAmount: dto.minimumOrderAmount }
            : {}),
        },
      });

      if (primaryBranch) {
        await tx.restaurantBranch.update({
          where: { id: primaryBranch.id },
          data: {
            ...(dto.opensAt !== undefined ? { opensAt: dto.opensAt } : {}),
            ...(dto.closesAt !== undefined ? { closesAt: dto.closesAt } : {}),
            ...(dto.isOpen !== undefined ? { isOpen: dto.isOpen } : {}),
            ...(dto.addressLine !== undefined ? { addressLine: dto.addressLine.trim() } : {}),
            ...(dto.latitude !== undefined ? { latitude: dto.latitude } : {}),
            ...(dto.longitude !== undefined ? { longitude: dto.longitude } : {}),
          },
        });
      }

      return tx.restaurant.findUnique({
        where: { id: restaurant.id },
        include: { branches: true },
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Order Management (Strict State Machine + Ownership Check)
  // ---------------------------------------------------------------------------

  async listOrders(userId: string, status?: OrderStatus) {
    const partner = await this.getPartnerOrThrow(userId);
    return this.prisma.order.findMany({
      where: {
        restaurant: { partnerId: partner.id },
        ...(status ? { status } : {}),
      },
      include: {
        items: true,
        customer: { select: { fullName: true, phone: true } },
        restaurant: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
    });
  }

  async acceptOrder(userId: string, orderId: string, dto: AcceptOrderDto) {
    const partner = await this.getPartnerOrThrow(userId);
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, restaurant: { partnerId: partner.id } },
    });
    if (!order) throw new NotFoundException('Order not found for your business.');
    if (order.status !== OrderStatus.PLACED) {
      throw new BadRequestException(
        `Only PLACED orders can be accepted. Current status: ${order.status}`,
      );
    }

    const updatedResult = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.ACCEPTED,
          estimatedPrepMins: dto.estimatedPrepMins,
        },
      });
      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          actorId: userId,
          fromStatus: order.status,
          toStatus: OrderStatus.ACCEPTED,
          note: `Accepted with ${dto.estimatedPrepMins} mins prep time.`,
        },
      });
      return updated;
    });

    await this.notifications.createEvent({
      userId: order.customerId,
      title: 'Order Accepted',
      body: `Restaurant accepted your order. Est. prep time: ${dto.estimatedPrepMins} mins.`,
      type: 'ORDER_ACCEPTED',
      data: { orderId: order.id, status: OrderStatus.ACCEPTED },
    });

    return updatedResult;
  }

  async rejectOrder(userId: string, orderId: string, dto: RejectOrderDto) {
    const partner = await this.getPartnerOrThrow(userId);
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, restaurant: { partnerId: partner.id } },
    });
    if (!order) throw new NotFoundException('Order not found for your business.');
    if (order.status !== OrderStatus.PLACED) {
      throw new BadRequestException(
        `Only PLACED orders can be rejected. Current status: ${order.status}`,
      );
    }

    const updatedResult = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.REJECTED,
          cancelledAt: new Date(),
          cancelReason: dto.reason.trim(),
        },
      });
      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          actorId: userId,
          fromStatus: order.status,
          toStatus: OrderStatus.REJECTED,
          note: dto.reason.trim(),
        },
      });
      return updated;
    });

    await this.notifications.createEvent({
      userId: order.customerId,
      title: 'Order Rejected',
      body: `Restaurant could not accept your order: ${dto.reason.trim()}`,
      type: 'ORDER_REJECTED',
      data: { orderId: order.id, status: OrderStatus.REJECTED },
    });

    return updatedResult;
  }

  async advanceOrderStatus(
    userId: string,
    orderId: string,
    nextStatus: OrderStatus,
  ) {
    const partner = await this.getPartnerOrThrow(userId);
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, restaurant: { partnerId: partner.id } },
    });
    if (!order) throw new NotFoundException('Order not found for your business.');

    const allowed = PARTNER_ALLOWED_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(nextStatus)) {
      throw new BadRequestException(
        `Cannot transition order from ${order.status} to ${nextStatus}.`,
      );
    }

    const updatedResult = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: order.id },
        data: { status: nextStatus },
      });
      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          actorId: userId,
          fromStatus: order.status,
          toStatus: nextStatus,
        },
      });

      // Automatically initiate rider dispatch when food is READY_FOR_PICKUP!
      if (nextStatus === OrderStatus.READY_FOR_PICKUP) {
        const offerExpiresAt = new Date(Date.now() + 2 * 60 * 1000);
        await tx.deliveryAssignment.upsert({
          where: { orderId: order.id },
          update: {},
          create: {
            orderId: order.id,
            status: DeliveryStatus.SEARCHING_RIDER,
            riderEarning: 40, // Base estimate configurable in dispatch milestone
            offerExpiresAt,
          },
        });
      }

      return updated;
    });

    await this.notifications.createEvent({
      userId: order.customerId,
      title: 'Order Update',
      body: `Your order is now ${nextStatus.replace(/_/g, ' ')}.`,
      type: `ORDER_${nextStatus}`,
      data: { orderId: order.id, status: nextStatus },
    });

    return updatedResult;
  }

  // ---------------------------------------------------------------------------
  // Menu Categories & Items
  // ---------------------------------------------------------------------------

  async listCategories(userId: string, restaurantId: string) {
    await this.assertRestaurantOwner(userId, restaurantId);
    return this.prisma.foodCategory.findMany({
      where: { restaurantId },
      include: {
        menuItems: { where: { deletedAt: null }, orderBy: { sortOrder: 'asc' } },
      },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createCategory(
    userId: string,
    restaurantId: string,
    dto: CreateCategoryDto,
  ) {
    await this.assertRestaurantOwner(userId, restaurantId);
    return this.prisma.foodCategory.create({
      data: {
        restaurantId,
        name: dto.name.trim(),
        slug: slugify(dto.name),
        description: dto.description?.trim(),
        sortOrder: dto.sortOrder ?? 0,
      },
    });
  }

  async createMenuItem(
    userId: string,
    restaurantId: string,
    dto: CreateMenuItemDto,
  ) {
    await this.assertRestaurantOwner(userId, restaurantId);
    const cat = await this.prisma.foodCategory.findFirst({
      where: { id: dto.categoryId, restaurantId },
    });
    if (!cat) {
      throw new BadRequestException('Category does not belong to this restaurant.');
    }

    return this.prisma.menuItem.create({
      data: {
        restaurantId,
        categoryId: cat.id,
        name: dto.name.trim(),
        description: dto.description?.trim(),
        imageUrl: dto.imageUrl,
        basePrice: dto.basePrice,
        foodType: dto.foodType,
        isRecommended: dto.isRecommended ?? false,
        isAvailable: dto.isAvailable ?? true,
        prepTimeMins: dto.prepTimeMins,
      },
    });
  }

  async updateMenuItem(userId: string, itemId: string, dto: UpdateMenuItemDto) {
    const partner = await this.getPartnerOrThrow(userId);
    const item = await this.prisma.menuItem.findFirst({
      where: { id: itemId, deletedAt: null, restaurant: { partnerId: partner.id } },
    });
    if (!item) {
      throw new NotFoundException('Menu item not found for your business.');
    }

    const effectiveBase = dto.basePrice ?? Number(item.basePrice);
    if (dto.discountedPrice !== undefined && dto.discountedPrice > 0) {
      if (dto.discountedPrice >= effectiveBase) {
        throw new BadRequestException(
          'Discounted price must be lower than base price.',
        );
      }
    }

    return this.prisma.menuItem.update({
      where: { id: item.id },
      data: {
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description.trim() } : {}),
        ...(dto.imageUrl !== undefined ? { imageUrl: dto.imageUrl } : {}),
        ...(dto.basePrice !== undefined ? { basePrice: dto.basePrice } : {}),
        ...(dto.discountedPrice !== undefined
          ? { discountedPrice: dto.discountedPrice > 0 ? dto.discountedPrice : null }
          : {}),
        ...(dto.foodType ? { foodType: dto.foodType } : {}),
        ...(dto.isAvailable !== undefined ? { isAvailable: dto.isAvailable } : {}),
        ...(dto.isRecommended !== undefined ? { isRecommended: dto.isRecommended } : {}),
        ...(dto.isBestseller !== undefined ? { isBestseller: dto.isBestseller } : {}),
      },
    });
  }

  async updateCategory(userId: string, categoryId: string, dto: UpdateCategoryDto) {
    const partner = await this.getPartnerOrThrow(userId);
    const cat = await this.prisma.foodCategory.findFirst({
      where: { id: categoryId, restaurant: { partnerId: partner.id } },
    });
    if (!cat) {
      throw new NotFoundException('Category not found for your business.');
    }
    return this.prisma.foodCategory.update({
      where: { id: cat.id },
      data: {
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description.trim() } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      },
    });
  }

  async deleteCategory(userId: string, categoryId: string) {
    const partner = await this.getPartnerOrThrow(userId);
    const cat = await this.prisma.foodCategory.findFirst({
      where: { id: categoryId, restaurant: { partnerId: partner.id } },
      include: { _count: { select: { menuItems: { where: { deletedAt: null } } } } },
    });
    if (!cat) throw new NotFoundException('Category not found for your business.');
    if (cat._count.menuItems > 0) {
      throw new BadRequestException(
        'Move or delete dishes in this category before deleting it.',
      );
    }
    await this.prisma.foodCategory.delete({ where: { id: cat.id } });
    return { deleted: true };
  }

  async reorderCategories(
    userId: string,
    restaurantId: string,
    orderedCategoryIds: string[],
  ) {
    await this.assertRestaurantOwner(userId, restaurantId);
    await this.prisma.$transaction(
      orderedCategoryIds.map((id, idx) =>
        this.prisma.foodCategory.updateMany({
          where: { id, restaurantId },
          data: { sortOrder: idx },
        }),
      ),
    );
    return { reordered: true };
  }

  async addCustomizationGroup(
    userId: string,
    itemId: string,
    dto: CreateCustomizationGroupDto,
  ) {
    const partner = await this.getPartnerOrThrow(userId);
    const item = await this.prisma.menuItem.findFirst({
      where: { id: itemId, deletedAt: null, restaurant: { partnerId: partner.id } },
    });
    if (!item) throw new NotFoundException('Menu item not found for your business.');

    return this.prisma.menuCustomizationGroup.create({
      data: {
        menuItemId: item.id,
        name: dto.name.trim(),
        isRequired: dto.isRequired ?? false,
        minSelect: dto.minSelect ?? 0,
        maxSelect: dto.maxSelect ?? 1,
        options: {
          create: dto.options.map((opt, idx) => ({
            name: opt.name.trim(),
            priceDelta: opt.priceDelta,
            isDefault: opt.isDefault ?? false,
            sortOrder: idx,
          })),
        },
      },
      include: { options: true },
    });
  }

  async getVerificationHistory(userId: string, restaurantId: string) {
    await this.assertRestaurantOwner(userId, restaurantId);
    return this.prisma.verificationHistory.findMany({
      where: { entityType: 'RESTAURANT', entityId: restaurantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteMenuItem(userId: string, itemId: string) {
    const partner = await this.getPartnerOrThrow(userId);
    const item = await this.prisma.menuItem.findFirst({
      where: { id: itemId, deletedAt: null, restaurant: { partnerId: partner.id } },
    });
    if (!item) {
      throw new NotFoundException('Menu item not found for your business.');
    }
    await this.prisma.menuItem.update({
      where: { id: item.id },
      data: { deletedAt: new Date(), isAvailable: false },
    });
    return { deleted: true };
  }

  // ---------------------------------------------------------------------------
  // Offers & Coupons
  // ---------------------------------------------------------------------------

  async listOffers(userId: string) {
    const partner = await this.getPartnerOrThrow(userId);
    return this.prisma.coupon.findMany({
      where: { deletedAt: null, restaurant: { partnerId: partner.id } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createOffer(userId: string, dto: CreatePartnerOfferDto) {
    await this.assertRestaurantOwner(userId, dto.restaurantId);
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (endsAt <= startsAt) {
      throw new BadRequestException('Offer end date must be after start date.');
    }

    return this.prisma.coupon.create({
      data: {
        restaurantId: dto.restaurantId,
        code: dto.code.trim().toUpperCase(),
        title: dto.title.trim(),
        description: dto.description?.trim(),
        discountType: dto.discountType,
        discountValue: dto.discountValue,
        maxDiscount: dto.maxDiscount,
        minOrderAmount: dto.minOrderAmount ?? 0,
        startsAt,
        endsAt,
        isActive: true,
      },
    });
  }

  async toggleOffer(userId: string, couponId: string, isActive: boolean) {
    const partner = await this.getPartnerOrThrow(userId);
    const coupon = await this.prisma.coupon.findFirst({
      where: { id: couponId, deletedAt: null, restaurant: { partnerId: partner.id } },
    });
    if (!coupon) throw new NotFoundException('Offer not found for your business.');
    return this.prisma.coupon.update({
      where: { id: coupon.id },
      data: { isActive },
    });
  }

  // ---------------------------------------------------------------------------
  // Mess & Tiffin Management
  // ---------------------------------------------------------------------------

  async listMessProviders(userId: string) {
    const partner = await this.getPartnerOrThrow(userId);
    return this.prisma.messTiffinProvider.findMany({
      where: { partnerId: partner.id, deletedAt: null },
      include: {
        mealPlans: true,
        subscriptionPlans: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createMessProvider(userId: string, dto: CreateMessProviderDto) {
    const partner = await this.getPartnerOrThrow(userId);
    return this.prisma.messTiffinProvider.create({
      data: {
        partnerId: partner.id,
        name: dto.name.trim(),
        slug: slugify(dto.name),
        description: dto.description?.trim(),
        isPureVeg: dto.isPureVeg ?? true,
        addressLine: dto.addressLine.trim(),
        city: dto.city.trim(),
        state: dto.state.trim(),
        postalCode: dto.postalCode.trim(),
        latitude: dto.latitude,
        longitude: dto.longitude,
        deliveryRadiusKm: dto.deliveryRadiusKm ?? 5,
        subscriptionCapacity: dto.subscriptionCapacity ?? 50,
        // Never auto-approve new providers
        approvalStatus: ApprovalStatus.PENDING,
      },
    });
  }

  async createMealPlan(
    userId: string,
    providerId: string,
    dto: CreateMealPlanDto,
  ) {
    await this.assertMessOwner(userId, providerId);
    return this.prisma.mealPlan.create({
      data: {
        providerId,
        name: dto.name.trim(),
        description: dto.description?.trim(),
        foodType: dto.foodType,
        mealSlots: dto.mealSlots,
        baseDailyPrice: dto.baseDailyPrice,
      },
    });
  }

  async createSubscriptionPlan(
    userId: string,
    providerId: string,
    dto: CreateSubscriptionPlanDto,
  ) {
    await this.assertMessOwner(userId, providerId);
    const mealPlan = await this.prisma.mealPlan.findFirst({
      where: { id: dto.mealPlanId, providerId },
    });
    if (!mealPlan) {
      throw new BadRequestException('Meal plan does not belong to this provider.');
    }

    return this.prisma.subscriptionPlan.create({
      data: {
        providerId,
        mealPlanId: mealPlan.id,
        name: dto.name.trim(),
        durationType: dto.durationType,
        durationDays: dto.durationDays,
        price: dto.price,
        maxSkipMeals: dto.maxSkipMeals ?? 4,
        skipCutoffMinutes: dto.skipCutoffMinutes ?? 180,
        deliveryDaysOfWeek: dto.deliveryDaysOfWeek,
      },
    });
  }

  async upsertDailyMenu(
    userId: string,
    providerId: string,
    dto: UpsertDailyMenuDto,
  ) {
    await this.assertMessOwner(userId, providerId);
    const menuDate = new Date(dto.menuDate);

    return this.prisma.dailySubscriptionMenu.upsert({
      where: {
        providerId_menuDate_mealSlot: {
          providerId,
          menuDate,
          mealSlot: dto.mealSlot,
        },
      },
      update: {
        title: dto.title.trim(),
        itemsDescription: dto.itemsDescription.trim(),
        foodType: dto.foodType,
        isPublished: dto.isPublished ?? true,
      },
      create: {
        providerId,
        menuDate,
        mealSlot: dto.mealSlot,
        title: dto.title.trim(),
        itemsDescription: dto.itemsDescription.trim(),
        foodType: dto.foodType,
        isPublished: dto.isPublished ?? true,
      },
    });
  }

  async listDailyMenus(userId: string, providerId: string) {
    await this.assertMessOwner(userId, providerId);
    return this.prisma.dailySubscriptionMenu.findMany({
      where: { providerId },
      orderBy: [{ menuDate: 'asc' }, { mealSlot: 'asc' }],
    });
  }
}
