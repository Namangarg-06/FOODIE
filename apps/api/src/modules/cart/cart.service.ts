import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DiscountType, Prisma } from '@biteroute/db';
import { PrismaService } from '../../prisma/prisma.service';

interface PricingConfig {
  taxRatePercent: number;
  baseDeliveryFee: number;
  freeDeliveryThreshold: number;
  platformFee: number;
}

const DEFAULT_PRICING_CONFIG: PricingConfig = {
  taxRatePercent: 5,
  baseDeliveryFee: 30,
  freeDeliveryThreshold: 499,
  platformFee: 5,
};

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  private async getPricingConfig(): Promise<PricingConfig> {
    const setting = await this.prisma.platformSetting.findUnique({
      where: { key: 'pricing_config' },
    });
    if (!setting || typeof setting.value !== 'object' || setting.value === null) {
      return DEFAULT_PRICING_CONFIG;
    }
    const raw = setting.value as Record<string, unknown>;
    return {
      taxRatePercent: Math.max(0, Number(raw.taxRatePercent ?? DEFAULT_PRICING_CONFIG.taxRatePercent)),
      baseDeliveryFee: Math.max(0, Number(raw.baseDeliveryFee ?? DEFAULT_PRICING_CONFIG.baseDeliveryFee)),
      freeDeliveryThreshold: Math.max(
        0,
        Number(raw.freeDeliveryThreshold ?? DEFAULT_PRICING_CONFIG.freeDeliveryThreshold),
      ),
      platformFee: Math.max(0, Number(raw.platformFee ?? DEFAULT_PRICING_CONFIG.platformFee)),
    };
  }

  async getOrCreateCart(userId: string) {
    let cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      cart = await this.prisma.cart.create({ data: { userId } });
    }
    return this.buildCartResponse(userId);
  }

  async addItem(
    userId: string,
    menuItemId: string,
    quantity: number,
    selectedCustomizationIds: string[] = [],
    specialInstructions?: string,
    replaceCart = false,
  ) {
    if (quantity < 1 || quantity > 20) {
      throw new BadRequestException('Quantity must be between 1 and 20.');
    }

    const menuItem = await this.prisma.menuItem.findFirst({
      where: { id: menuItemId, deletedAt: null, isRemovedByAdmin: false },
      include: {
        restaurant: {
          select: { approvalStatus: true, isActive: true, isTemporarilyClosed: true },
        },
        customizationGroups: { include: { options: true } },
      },
    });

    if (!menuItem || !menuItem.isAvailable) {
      throw new NotFoundException('Menu item is currently unavailable.');
    }

    if (
      menuItem.restaurant.approvalStatus !== 'APPROVED' ||
      !menuItem.restaurant.isActive ||
      menuItem.restaurant.isTemporarilyClosed
    ) {
      throw new UnprocessableEntityException(
        'This restaurant is currently not accepting orders.',
      );
    }

    // Validate every selected customization belongs to this menu item
    const validOptionIds = new Set(
      menuItem.customizationGroups.flatMap((g) =>
        g.options.filter((o) => o.isAvailable).map((o) => o.id),
      ),
    );
    for (const optionId of selectedCustomizationIds) {
      if (!validOptionIds.has(optionId)) {
        throw new BadRequestException('Invalid customization option selected.');
      }
    }

    await this.prisma.$transaction(async (tx) => {
      let cart = await tx.cart.findUnique({ where: { userId } });
      if (!cart) {
        cart = await tx.cart.create({
          data: { userId, restaurantId: menuItem.restaurantId },
        });
      }

      // Single-restaurant cart rule: require explicit confirmation before replacing cart!
      if (cart.restaurantId && cart.restaurantId !== menuItem.restaurantId) {
        if (!replaceCart) {
          throw new ConflictException(
            'Your cart contains items from another restaurant. Confirm replaceCart=true to replace it.',
          );
        }
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
        cart = await tx.cart.update({
          where: { id: cart.id },
          data: { restaurantId: menuItem.restaurantId, couponId: null },
        });
      } else if (!cart.restaurantId) {
        cart = await tx.cart.update({
          where: { id: cart.id },
          data: { restaurantId: menuItem.restaurantId },
        });
      }

      await tx.cartItem.create({
        data: {
          cartId: cart.id,
          menuItemId: menuItem.id,
          quantity,
          selectedCustomizationIds: selectedCustomizationIds as Prisma.InputJsonValue,
          specialInstructions: specialInstructions?.trim(),
        },
      });
    });

    return this.buildCartResponse(userId);
  }

  async updateItemQuantity(userId: string, itemId: string, quantity: number) {
    if (quantity < 0 || quantity > 20) {
      throw new BadRequestException('Quantity must be between 0 and 20.');
    }

    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      throw new NotFoundException('Cart not found.');
    }

    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
    });
    if (!item) {
      throw new NotFoundException('Cart item not found.');
    }

    if (quantity === 0) {
      await this.prisma.cartItem.delete({ where: { id: item.id } });
    } else {
      await this.prisma.cartItem.update({
        where: { id: item.id },
        data: { quantity },
      });
    }

    const remaining = await this.prisma.cartItem.count({
      where: { cartId: cart.id },
    });
    if (remaining === 0) {
      await this.prisma.cart.update({
        where: { id: cart.id },
        data: { restaurantId: null, couponId: null },
      });
    }

    return this.buildCartResponse(userId);
  }

  async removeItem(userId: string, itemId: string) {
    return this.updateItemQuantity(userId, itemId, 0);
  }

  async clearCart(userId: string) {
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (cart) {
      await this.prisma.$transaction([
        this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } }),
        this.prisma.cart.update({
          where: { id: cart.id },
          data: { restaurantId: null, couponId: null, notes: null },
        }),
      ]);
    }
    return this.buildCartResponse(userId);
  }

  async applyCoupon(userId: string, code: string) {
    const summary = await this.buildCartResponse(userId);
    if (!summary.restaurantId || summary.items.length === 0) {
      throw new UnprocessableEntityException('Add items to your cart before applying a coupon.');
    }

    const normalized = code.trim().toUpperCase();
    const coupon = await this.prisma.coupon.findFirst({
      where: {
        code: normalized,
        isActive: true,
        deletedAt: null,
        startsAt: { lte: new Date() },
        endsAt: { gte: new Date() },
        OR: [{ restaurantId: null }, { restaurantId: summary.restaurantId }],
      },
    });

    if (!coupon) {
      throw new UnprocessableEntityException('Coupon code is invalid or expired.');
    }

    if (summary.subtotal < Number(coupon.minOrderAmount)) {
      throw new UnprocessableEntityException(
        `Minimum order amount of ₹${Number(coupon.minOrderAmount).toFixed(2)} required for this coupon.`,
      );
    }

    const userUsageCount = await this.prisma.couponUsage.count({
      where: { couponId: coupon.id, userId },
    });
    if (userUsageCount >= coupon.perUserLimit) {
      throw new UnprocessableEntityException('You have already reached the usage limit for this coupon.');
    }

    if (coupon.totalLimit !== null) {
      const totalUsage = await this.prisma.couponUsage.count({
        where: { couponId: coupon.id },
      });
      if (totalUsage >= coupon.totalLimit) {
        throw new UnprocessableEntityException('This coupon is no longer available.');
      }
    }

    await this.prisma.cart.update({
      where: { userId },
      data: { couponId: coupon.id },
    });

    return this.buildCartResponse(userId);
  }

  async removeCoupon(userId: string) {
    await this.prisma.cart.updateMany({
      where: { userId },
      data: { couponId: null },
    });
    return this.buildCartResponse(userId);
  }

  async buildCartResponse(userId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        restaurant: {
          select: { id: true, name: true, logoUrl: true, prepTimeMins: true },
        },
        coupon: true,
        items: {
          orderBy: { createdAt: 'asc' },
          include: {
            menuItem: {
              include: {
                customizationGroups: { include: { options: true } },
              },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return {
        id: cart?.id ?? null,
        restaurantId: null,
        restaurant: null,
        coupon: null,
        items: [],
        subtotal: 0,
        discountAmount: 0,
        taxAmount: 0,
        deliveryFee: 0,
        platformFee: 0,
        totalAmount: 0,
        currency: 'INR',
      };
    }

    let subtotal = 0;
    const mappedItems = cart.items.map((ci) => {
      const selectedIds = Array.isArray(ci.selectedCustomizationIds)
        ? (ci.selectedCustomizationIds as string[])
        : [];
      const optionMap = new Map(
        ci.menuItem.customizationGroups.flatMap((g) =>
          g.options.map((o) => [o.id, o]),
        ),
      );
      const selectedOptions = selectedIds
        .map((id) => optionMap.get(id))
        .filter((o): o is NonNullable<typeof o> => Boolean(o))
        .map((o) => ({
          id: o.id,
          name: o.name,
          priceDelta: Number(o.priceDelta),
        }));

      const extrasTotal = selectedOptions.reduce((sum, o) => sum + o.priceDelta, 0);
      const base = Number(ci.menuItem.basePrice);
      const disc = ci.menuItem.discountedPrice
        ? Number(ci.menuItem.discountedPrice)
        : null;
      const effectiveBase = disc !== null && disc > 0 && disc < base ? disc : base;
      const unitPrice = roundMoney(effectiveBase + extrasTotal);
      const lineTotal = roundMoney(unitPrice * ci.quantity);
      subtotal = roundMoney(subtotal + lineTotal);

      return {
        id: ci.id,
        menuItemId: ci.menuItemId,
        name: ci.menuItem.name,
        imageUrl: ci.menuItem.imageUrl,
        foodType: ci.menuItem.foodType,
        isAvailable: ci.menuItem.isAvailable,
        quantity: ci.quantity,
        unitPrice,
        lineTotal,
        selectedOptions,
        specialInstructions: ci.specialInstructions,
      };
    });

    let discountAmount = 0;
    let activeCoupon: { id: string; code: string; title: string } | null = null;
    if (cart.coupon && cart.coupon.isActive && !cart.coupon.deletedAt) {
      if (subtotal >= Number(cart.coupon.minOrderAmount)) {
        if (cart.coupon.discountType === DiscountType.PERCENTAGE) {
          const pct = (subtotal * Number(cart.coupon.discountValue)) / 100;
          discountAmount = cart.coupon.maxDiscount
            ? Math.min(pct, Number(cart.coupon.maxDiscount))
            : pct;
        } else {
          discountAmount = Number(cart.coupon.discountValue);
        }
        discountAmount = roundMoney(Math.min(discountAmount, subtotal));
        activeCoupon = {
          id: cart.coupon.id,
          code: cart.coupon.code,
          title: cart.coupon.title,
        };
      }
    }

    const pricing = await this.getPricingConfig();
    const discountedSubtotal = Math.max(0, roundMoney(subtotal - discountAmount));
    const taxAmount = roundMoney((discountedSubtotal * pricing.taxRatePercent) / 100);
    const deliveryFee =
      discountedSubtotal >= pricing.freeDeliveryThreshold ? 0 : pricing.baseDeliveryFee;
    const platformFee = pricing.platformFee;
    const totalAmount = roundMoney(
      discountedSubtotal + taxAmount + deliveryFee + platformFee,
    );

    return {
      id: cart.id,
      restaurantId: cart.restaurantId,
      restaurant: cart.restaurant,
      coupon: activeCoupon,
      items: mappedItems,
      subtotal,
      discountAmount,
      taxAmount,
      taxRatePercent: pricing.taxRatePercent,
      deliveryFee,
      platformFee,
      totalAmount,
      currency: 'INR',
    };
  }
}
