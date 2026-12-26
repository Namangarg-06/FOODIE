import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  NotFoundException,
  Param,
  Post,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { randomBytes, randomInt } from 'crypto';
import { OrderStatus, Prisma, UserRole } from '@biteroute/db';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import { calculateDistanceKm } from '../../common/utils/geo.util';
import { PrismaService } from '../../prisma/prisma.service';
import { CartService } from '../cart/cart.service';
import { NotificationsService } from '../notifications/notifications.service';

class CreateOrderDto {
  @IsUUID()
  addressId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  customerNotes?: string;
}

class CancelOrderDto {
  @IsOptional()
  @IsString()
  @MaxLength(250)
  reason?: string;
}

const CANCELLABLE_STATUSES: OrderStatus[] = [
  OrderStatus.PENDING_PAYMENT,
  OrderStatus.PLACED,
  OrderStatus.ACCEPTED,
];

@ApiTags('Orders')
@ApiBearerAuth()
@Roles(UserRole.CUSTOMER)
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cartService: CartService,
    private readonly notifications: NotificationsService,
  ) {}

  @Post()
  @ApiOperation({
    summary:
      'Create a real order from the customer cart (PENDING_PAYMENT — never simulates payment capture)',
  })
  async createOrder(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateOrderDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    if (idempotencyKey) {
      const existing = await this.prisma.order.findUnique({
        where: { idempotencyKey },
        include: { items: true },
      });
      if (existing && existing.customerId === user.id) {
        return existing;
      }
    }

    const address = await this.prisma.address.findFirst({
      where: { id: dto.addressId, userId: user.id },
    });
    if (!address) {
      throw new NotFoundException('Selected delivery address not found.');
    }

    const cartSummary = await this.cartService.buildCartResponse(user.id);
    if (!cartSummary.restaurantId || cartSummary.items.length === 0) {
      throw new UnprocessableEntityException('Your cart is empty.');
    }

    const unavailable = cartSummary.items.find((i) => !i.isAvailable);
    if (unavailable) {
      throw new UnprocessableEntityException(
        `"${unavailable.name}" is currently unavailable. Please remove it before checking out.`,
      );
    }

    const branch = await this.prisma.restaurantBranch.findFirst({
      where: { restaurantId: cartSummary.restaurantId },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
      include: {
        restaurant: {
          select: {
            approvalStatus: true,
            isActive: true,
            isTemporarilyClosed: true,
            partner: { select: { userId: true } },
          },
        },
      },
    });

    if (
      branch &&
      (branch.restaurant.approvalStatus !== 'APPROVED' ||
        !branch.restaurant.isActive ||
        branch.restaurant.isTemporarilyClosed)
    ) {
      throw new UnprocessableEntityException(
        'This restaurant is currently closed or unavailable for orders.',
      );
    }

    if (branch) {
      const distanceKm = calculateDistanceKm(
        Number(address.latitude),
        Number(address.longitude),
        Number(branch.latitude),
        Number(branch.longitude),
      );
      if (distanceKm > Number(branch.deliveryRadiusKm)) {
        throw new UnprocessableEntityException(
          `Your address is ${distanceKm} km away, outside this restaurant's ${Number(
            branch.deliveryRadiusKm,
          )} km delivery radius.`,
        );
      }
    }

    const orderNumber = `BR-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;
    // Cryptographically secure 4-digit delivery verification OTP (shown only to customer, never rider)
    const deliveryOtp = randomInt(1000, 10000).toString();

    const created = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNumber,
          customerId: user.id,
          restaurantId: cartSummary.restaurantId!,
          branchId: branch?.id,
          addressId: address.id,
          couponId: cartSummary.coupon?.id,
          deliveryAddressSnapshot: {
            label: address.label,
            addressLine1: address.addressLine1,
            addressLine2: address.addressLine2,
            landmark: address.landmark,
            city: address.city,
            state: address.state,
            postalCode: address.postalCode,
            latitude: Number(address.latitude),
            longitude: Number(address.longitude),
          } as Prisma.InputJsonValue,
          status: OrderStatus.PENDING_PAYMENT,
          currency: 'INR',
          subtotal: cartSummary.subtotal,
          taxAmount: cartSummary.taxAmount,
          deliveryFee: cartSummary.deliveryFee,
          platformFee: cartSummary.platformFee,
          discountAmount: cartSummary.discountAmount,
          totalAmount: cartSummary.totalAmount,
          idempotencyKey: idempotencyKey?.trim() || null,
          deliveryOtp,
          customerNotes: dto.customerNotes?.trim(),
          items: {
            create: cartSummary.items.map((item) => ({
              menuItemId: item.menuItemId,
              itemNameSnapshot: item.name,
              customizationsSnapshot: item.selectedOptions as Prisma.InputJsonValue,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              lineTotal: item.lineTotal,
              specialInstructions: item.specialInstructions,
            })),
          },
          events: {
            create: {
              actorId: user.id,
              toStatus: OrderStatus.PENDING_PAYMENT,
              note: 'Order created from cart; awaiting online payment confirmation.',
            },
          },
        },
        include: {
          items: true,
          restaurant: { select: { id: true, name: true, logoUrl: true } },
        },
      });

      if (cartSummary.coupon) {
        await tx.couponUsage.create({
          data: {
            couponId: cartSummary.coupon.id,
            userId: user.id,
            orderId: order.id,
            discountApplied: cartSummary.discountAmount,
          },
        });
      }

      if (cartSummary.id) {
        await tx.cartItem.deleteMany({ where: { cartId: cartSummary.id } });
        await tx.cart.update({
          where: { id: cartSummary.id },
          data: { restaurantId: null, couponId: null, notes: null },
        });
      }

      return order;
    });

    if (branch?.restaurant?.partner?.userId) {
      await this.notifications.createEvent({
        userId: branch.restaurant.partner.userId,
        title: 'New BiteRoute Order',
        body: `Order ${created.orderNumber} received (₹${Number(created.totalAmount).toFixed(2)}).`,
        type: 'ORDER_PLACED',
        data: { orderId: created.id, orderNumber: created.orderNumber },
      });
    }

    return created;
  }

  @Get()
  @ApiOperation({ summary: 'List orders placed by the authenticated customer' })
  listMine(@CurrentUser() user: AuthUser) {
    return this.prisma.order.findMany({
      where: { customerId: user.id },
      include: {
        items: true,
        restaurant: { select: { id: true, name: true, logoUrl: true } },
        payment: { select: { id: true, status: true, amount: true, currency: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details & timeline of a customer order' })
  async findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, customerId: user.id },
      include: {
        items: true,
        restaurant: { select: { id: true, name: true, logoUrl: true, prepTimeMins: true } },
        events: { orderBy: { createdAt: 'asc' } },
        payment: {
          select: {
            id: true,
            status: true,
            amount: true,
            currency: true,
            method: true,
            refunds: { orderBy: { createdAt: 'desc' } },
          },
        },
        deliveryAssignment: {
          select: {
            id: true,
            status: true,
            distanceKm: true,
            assignedAt: true,
            pickedUpAt: true,
            deliveredAt: true,
            failureReason: true,
            deliveryPartner: {
              select: {
                vehicleType: true,
                user: { select: { fullName: true } },
              },
            },
          },
        },
      },
    });
    if (!order) {
      throw new NotFoundException('Order not found.');
    }
    return order;
  }

  @Get(':id/track')
  @ApiOperation({
    summary: 'Customer-safe live order tracking (never leaks rider private details)',
  })
  async track(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, customerId: user.id },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        estimatedPrepMins: true,
        deliveryAssignment: {
          select: {
            status: true,
            pickedUpAt: true,
            deliveredAt: true,
            deliveryPartner: {
              select: {
                vehicleType: true,
                currentLat: true,
                currentLng: true,
                lastLocationAt: true,
                user: { select: { fullName: true } },
              },
            },
          },
        },
      },
    });
    if (!order) {
      throw new NotFoundException('Order not found.');
    }
    return order;
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel an order if still in a cancellable state' })
  async cancel(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: CancelOrderDto,
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id, customerId: user.id },
    });
    if (!order) {
      throw new NotFoundException('Order not found.');
    }
    if (!CANCELLABLE_STATUSES.includes(order.status)) {
      throw new BadRequestException(
        `Order in status "${order.status}" can no longer be cancelled.`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // Atomic status guard prevents cancelling if restaurant/rider advances concurrently
      const guarded = await tx.order.updateMany({
        where: {
          id: order.id,
          customerId: user.id,
          status: { in: CANCELLABLE_STATUSES },
        },
        data: {
          status: OrderStatus.CANCELLED,
          cancelledAt: new Date(),
          cancelReason: dto.reason?.trim() ?? 'Cancelled by customer',
        },
      });
      if (guarded.count === 0) {
        throw new BadRequestException('Order status changed and can no longer be cancelled.');
      }
      const updated = await tx.order.findUnique({ where: { id: order.id } });
      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          actorId: user.id,
          fromStatus: order.status,
          toStatus: OrderStatus.CANCELLED,
          note: dto.reason?.trim() ?? 'Cancelled by customer',
        },
      });
      return updated;
    });
  }

  @Post(':id/reorder')
  @ApiOperation({ summary: 'Copy available items from a past order back into the cart' })
  async reorder(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, customerId: user.id },
      include: { items: true },
    });
    if (!order) {
      throw new NotFoundException('Order not found.');
    }

    await this.cartService.clearCart(user.id);
    for (const item of order.items) {
      if (!item.menuItemId) continue;
      try {
        await this.cartService.addItem(user.id, item.menuItemId, item.quantity, []);
      } catch {
        // Skip items that are no longer available
      }
    }
    return this.cartService.buildCartResponse(user.id);
  }
}
