import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import {
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  Prisma,
  RefundStatus,
} from '@biteroute/db';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  InitiateRefundDto,
  VerifyRazorpayPaymentDto,
} from './dto/payments.dto';

function safeEqualsHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly notifications: NotificationsService,
  ) {}

  private getRazorpayCredentials(): { keyId: string; keySecret: string } {
    const keyId = this.configService.get<string>('RAZORPAY_KEY_ID');
    const keySecret = this.configService.get<string>('RAZORPAY_KEY_SECRET');
    if (
      !keyId ||
      !keySecret ||
      keyId.includes('replace_me') ||
      keySecret.includes('replace_me')
    ) {
      throw new ServiceUnavailableException(
        'Razorpay test credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.',
      );
    }
    return { keyId, keySecret };
  }

  private getWebhookSecret(): string {
    const secret = this.configService.get<string>('RAZORPAY_WEBHOOK_SECRET');
    if (!secret || secret.includes('replace_me')) {
      throw new ServiceUnavailableException(
        'RAZORPAY_WEBHOOK_SECRET is not configured.',
      );
    }
    return secret;
  }

  // ---------------------------------------------------------------------------
  // 1. Create Razorpay Order (Amount ALWAYS calculated server-side in paise!)
  // ---------------------------------------------------------------------------

  async createRazorpayOrder(userId: string, orderId: string) {
    const { keyId, keySecret } = this.getRazorpayCredentials();

    const order = await this.prisma.order.findFirst({
      where: { id: orderId, customerId: userId },
      include: { payment: true },
    });
    if (!order) {
      throw new NotFoundException('Order not found.');
    }
    if (order.status !== OrderStatus.PENDING_PAYMENT) {
      throw new UnprocessableEntityException(
        `Order in status "${order.status}" cannot start a new online payment.`,
      );
    }
    if (order.payment?.status === PaymentStatus.CAPTURED) {
      throw new ConflictException('Order has already been paid.');
    }

    const amountPaise = Math.round(Number(order.totalAmount) * 100);
    if (amountPaise < 100) {
      throw new BadRequestException('Minimum payable amount for Razorpay is ₹1.00.');
    }

    // Reuse existing PENDING Razorpay order for the same amount to avoid duplicate payment orders
    if (
      order.payment &&
      order.payment.provider === PaymentProvider.RAZORPAY &&
      order.payment.status === PaymentStatus.PENDING &&
      order.payment.providerOrderId.startsWith('order_') &&
      Math.round(Number(order.payment.amount) * 100) === amountPaise
    ) {
      return {
        keyId,
        paymentId: order.payment.id,
        orderId: order.id,
        orderNumber: order.orderNumber,
        razorpayOrderId: order.payment.providerOrderId,
        amountPaise,
        currency: order.currency,
        reused: true,
      };
    }

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: order.currency,
        receipt: order.orderNumber,
        notes: {
          orderId: order.id,
          orderNumber: order.orderNumber,
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => 'Razorpay error');
      this.logger.error(`Razorpay create order failed: ${response.status} ${errText}`);
      throw new ServiceUnavailableException(
        'Unable to create Razorpay payment order right now.',
      );
    }

    const rzpOrder = (await response.json()) as {
      id: string;
      amount: number;
      currency: string;
    };

    const payment = await this.prisma.payment.upsert({
      where: { orderId: order.id },
      update: {
        provider: PaymentProvider.RAZORPAY,
        providerOrderId: rzpOrder.id,
        amount: order.totalAmount,
        currency: order.currency,
        status: PaymentStatus.PENDING,
        signatureVerified: false,
      },
      create: {
        userId,
        orderId: order.id,
        provider: PaymentProvider.RAZORPAY,
        providerOrderId: rzpOrder.id,
        amount: order.totalAmount,
        currency: order.currency,
        status: PaymentStatus.PENDING,
        signatureVerified: false,
      },
    });

    // Return ONLY safe public checkout data — NEVER return keySecret!
    return {
      keyId,
      paymentId: payment.id,
      orderId: order.id,
      orderNumber: order.orderNumber,
      razorpayOrderId: rzpOrder.id,
      amountPaise: rzpOrder.amount,
      currency: rzpOrder.currency,
    };
  }

  // ---------------------------------------------------------------------------
  // 2. Verify Checkout Signature (Timing-Safe HMAC-SHA256 + Idempotent Tx)
  // ---------------------------------------------------------------------------

  async verifyRazorpayPayment(userId: string, dto: VerifyRazorpayPaymentDto) {
    const { keySecret } = this.getRazorpayCredentials();

    const payment = await this.prisma.payment.findFirst({
      where: {
        orderId: dto.orderId,
        userId,
        providerOrderId: dto.razorpayOrderId,
      },
      include: {
        order: {
          include: {
            restaurant: {
              select: { partner: { select: { userId: true } } },
            },
          },
        },
      },
    });

    if (!payment || !payment.order) {
      throw new NotFoundException('Payment attempt not found for this order.');
    }

    // Idempotency: duplicate callback after capture safely returns confirmed state
    if (payment.status === PaymentStatus.CAPTURED) {
      return {
        verified: true,
        alreadyProcessed: true,
        paymentId: payment.id,
        status: payment.status,
        orderStatus: payment.order.status,
      };
    }

    const expectedSignature = createHmac('sha256', keySecret)
      .update(`${dto.razorpayOrderId}|${dto.razorpayPaymentId}`)
      .digest('hex');

    if (!safeEqualsHex(expectedSignature, dto.razorpaySignature)) {
      throw new BadRequestException('Invalid Razorpay payment signature.');
    }

    const updated = await this.markPaymentCapturedTransactional(
      payment.id,
      payment.order.id,
      dto.razorpayPaymentId,
      undefined,
      userId,
    );

    if (payment.order.restaurant?.partner?.userId) {
      await this.notifications.createEvent({
        userId: payment.order.restaurant.partner.userId,
        title: 'Paid Order Received',
        body: `Order ${payment.order.orderNumber} payment verified.`,
        type: 'ORDER_PLACED',
        data: { orderId: payment.order.id },
      });
    }

    return {
      verified: true,
      alreadyProcessed: false,
      paymentId: updated.payment.id,
      status: updated.payment.status,
      orderStatus: updated.order.status,
    };
  }

  // ---------------------------------------------------------------------------
  // 3. Trusted Razorpay Webhook (Raw Body HMAC + Event Idempotency!)
  // ---------------------------------------------------------------------------

  async handleWebhook(
    rawBody: Buffer | undefined,
    signatureHeader: string | undefined,
    eventIdHeader: string | undefined,
  ) {
    if (!rawBody || !signatureHeader) {
      throw new UnauthorizedException('Missing webhook raw body or signature.');
    }

    const webhookSecret = this.getWebhookSecret();
    const expectedSignature = createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex');

    if (!safeEqualsHex(expectedSignature, signatureHeader)) {
      throw new UnauthorizedException('Invalid Razorpay webhook signature.');
    }

    const payload = JSON.parse(rawBody.toString('utf8')) as {
      event: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            amount?: number;
            currency?: string;
            method?: string;
            status?: string;
          };
        };
        refund?: {
          entity?: { id?: string; payment_id?: string; status?: string };
        };
      };
    };

    const providerEventId =
      eventIdHeader?.trim() ||
      `${payload.event}:${payload.payload?.payment?.entity?.id ?? payload.payload?.refund?.entity?.id ?? Date.now()}`;

    // Idempotency guard: skip already-processed webhook event IDs
    const existingEvent = await this.prisma.webhookEvent.findUnique({
      where: { providerEventId },
    });
    if (existingEvent?.processedAt) {
      return { received: true, duplicate: true };
    }

    const storedEvent =
      existingEvent ??
      (await this.prisma.webhookEvent.create({
        data: {
          provider: 'RAZORPAY',
          providerEventId,
          eventType: payload.event,
          payload: payload as unknown as Prisma.InputJsonValue,
        },
      }));

    try {
      const entity = payload.payload?.payment?.entity;
      if (
        (payload.event === 'payment.captured' || payload.event === 'order.paid') &&
        entity?.order_id &&
        entity?.id
      ) {
        const payment = await this.prisma.payment.findUnique({
          where: { providerOrderId: entity.order_id },
          include: { order: true },
        });
        if (payment?.order && payment.status !== PaymentStatus.CAPTURED) {
          const expectedPaise = Math.round(Number(payment.amount) * 100);
          if (entity.amount !== undefined && entity.amount !== expectedPaise) {
            throw new BadRequestException('Webhook payment amount mismatch.');
          }
          await this.markPaymentCapturedTransactional(
            payment.id,
            payment.order.id,
            entity.id,
            entity.method,
            payment.userId,
          );
        }
      } else if (payload.event === 'payment.failed' && entity?.order_id) {
        await this.prisma.payment.updateMany({
          where: {
            providerOrderId: entity.order_id,
            status: { not: PaymentStatus.CAPTURED },
          },
          data: { status: PaymentStatus.FAILED },
        });
      } else if (payload.event === 'refund.processed') {
        const refundEntity = payload.payload?.refund?.entity;
        if (refundEntity?.id) {
          const updatedRefund = await this.prisma.refund.findFirst({
            where: { providerRefundId: refundEntity.id },
          });
          if (updatedRefund) {
            await this.prisma.refund.update({
              where: { id: updatedRefund.id },
              data: { status: RefundStatus.PROCESSED, processedAt: new Date() },
            });
            const agg = await this.prisma.refund.aggregate({
              where: { paymentId: updatedRefund.paymentId, status: RefundStatus.PROCESSED },
              _sum: { amount: true },
            });
            const payment = await this.prisma.payment.findUnique({
              where: { id: updatedRefund.paymentId },
            });
            if (payment && Number(agg._sum.amount ?? 0) >= Number(payment.amount)) {
              await this.prisma.payment.update({
                where: { id: payment.id },
                data: { status: PaymentStatus.REFUNDED },
              });
            }
          }
        }
      } else if (payload.event === 'refund.failed') {
        const refundEntity = payload.payload?.refund?.entity;
        if (refundEntity?.id) {
          await this.prisma.refund.updateMany({
            where: { providerRefundId: refundEntity.id },
            data: { status: RefundStatus.FAILED },
          });
        }
      }

      await this.prisma.webhookEvent.update({
        where: { id: storedEvent.id },
        data: { processedAt: new Date(), processingError: null },
      });
      return { received: true, duplicate: false };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Webhook processing failed for ${providerEventId}: ${msg}`);
      await this.prisma.webhookEvent.update({
        where: { id: storedEvent.id },
        data: { processingError: msg },
      });
      throw error;
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Cash on Delivery (Eligibility-Checked — Never Marks Paid Prematurely!)
  // ---------------------------------------------------------------------------

  async selectCodPayment(userId: string, orderId: string) {
    const codSetting = await this.prisma.platformSetting.findUnique({
      where: { key: 'cod_config' },
    });
    const config = (codSetting?.value ?? {
      enabled: false,
      maxOrderAmount: 2000,
    }) as { enabled?: boolean; maxOrderAmount?: number };

    if (!config.enabled) {
      throw new UnprocessableEntityException(
        'Cash on Delivery is currently disabled.',
      );
    }

    const order = await this.prisma.order.findFirst({
      where: { id: orderId, customerId: userId },
    });
    if (!order) throw new NotFoundException('Order not found.');
    if (order.status !== OrderStatus.PENDING_PAYMENT) {
      throw new UnprocessableEntityException('Order cannot switch to COD now.');
    }
    if (
      config.maxOrderAmount !== undefined &&
      Number(order.totalAmount) > config.maxOrderAmount
    ) {
      throw new UnprocessableEntityException(
        `COD is only eligible for orders up to ₹${config.maxOrderAmount}.`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.upsert({
        where: { orderId: order.id },
        update: {
          provider: PaymentProvider.COD,
          providerOrderId: `cod_${order.orderNumber}`,
          amount: order.totalAmount,
          currency: order.currency,
          status: PaymentStatus.PENDING,
          method: 'cod',
          signatureVerified: false,
        },
        create: {
          userId,
          orderId: order.id,
          provider: PaymentProvider.COD,
          providerOrderId: `cod_${order.orderNumber}`,
          amount: order.totalAmount,
          currency: order.currency,
          status: PaymentStatus.PENDING,
          method: 'cod',
          signatureVerified: false,
        },
      });

      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.PLACED, placedAt: new Date() },
      });
      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          actorId: userId,
          fromStatus: OrderStatus.PENDING_PAYMENT,
          toStatus: OrderStatus.PLACED,
          note: 'COD selected (cash to be collected on delivery).',
        },
      });
      return { payment, orderStatus: updatedOrder.status };
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Admin Refund Initiation (Razorpay Refund API + Audit Log)
  // ---------------------------------------------------------------------------

  async initiateRefund(
    adminId: string,
    paymentId: string,
    dto: InitiateRefundDto,
  ) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
    });
    if (!payment) throw new NotFoundException('Payment not found.');
    if (payment.status !== PaymentStatus.CAPTURED || !payment.providerPaymentId) {
      throw new UnprocessableEntityException(
        'Only captured online payments can be refunded through Razorpay.',
      );
    }

    const existingRefunds = await this.prisma.refund.aggregate({
      where: {
        paymentId: payment.id,
        status: { in: [RefundStatus.INITIATED, RefundStatus.PROCESSED] },
      },
      _sum: { amount: true },
    });
    const alreadyRefunded = Number(existingRefunds._sum.amount ?? 0);
    const remainingRefundable =
      Math.round((Number(payment.amount) - alreadyRefunded) * 100) / 100;

    if (remainingRefundable <= 0) {
      throw new ConflictException('This payment has already been fully refunded.');
    }

    const refundAmount = dto.amount ?? remainingRefundable;
    if (refundAmount <= 0 || refundAmount > remainingRefundable) {
      throw new BadRequestException(
        `Invalid refund amount. Maximum remaining refundable amount is ₹${remainingRefundable}.`,
      );
    }

    const { keyId, keySecret } = this.getRazorpayCredentials();
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const amountPaise = Math.round(refundAmount * 100);

    const response = await fetch(
      `https://api.razorpay.com/v1/payments/${payment.providerPaymentId}/refund`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          notes: { reason: dto.reason },
        }),
      },
    );

    if (!response.ok) {
      const errText = await response.text().catch(() => 'Razorpay refund error');
      this.logger.error(`Razorpay refund failed: ${response.status} ${errText}`);
      throw new ServiceUnavailableException('Unable to initiate Razorpay refund.');
    }

    const rzpRefund = (await response.json()) as { id: string };

    return this.prisma.$transaction(async (tx) => {
      const refund = await tx.refund.create({
        data: {
          paymentId: payment.id,
          providerRefundId: rzpRefund.id,
          amount: refundAmount,
          reason: dto.reason.trim(),
          status: RefundStatus.INITIATED,
        },
      });
      await tx.adminAuditLog.create({
        data: {
          adminId,
          action: 'REFUND_INITIATED',
          entityType: 'PAYMENT',
          entityId: payment.id,
          metadata: { refundId: refund.id, amount: refundAmount },
        },
      });
      return {
        ...refund,
        note: 'Refund initiated with Razorpay. Settlement timing depends on the customer bank/UPI provider.',
      };
    });
  }

  private async markPaymentCapturedTransactional(
    paymentId: string,
    orderId: string,
    providerPaymentId: string,
    method: string | undefined,
    actorId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.update({
        where: { id: paymentId },
        data: {
          providerPaymentId,
          status: PaymentStatus.CAPTURED,
          signatureVerified: true,
          ...(method ? { method } : {}),
          capturedAt: new Date(),
        },
      });
      const existingOrder = await tx.order.findUnique({
        where: { id: orderId },
        select: { id: true, status: true },
      });

      // Safe out-of-order guard: only advance PENDING_PAYMENT -> PLACED
      let order = existingOrder;
      if (existingOrder?.status === OrderStatus.PENDING_PAYMENT) {
        order = await tx.order.update({
          where: { id: orderId },
          data: { status: OrderStatus.PLACED, placedAt: new Date() },
        });
        await tx.orderEvent.create({
          data: {
            orderId,
            actorId,
            fromStatus: OrderStatus.PENDING_PAYMENT,
            toStatus: OrderStatus.PLACED,
            note: 'Payment verified via Razorpay HMAC signature.',
          },
        });
      }
      return { payment, order: order! };
    });
  }
}
