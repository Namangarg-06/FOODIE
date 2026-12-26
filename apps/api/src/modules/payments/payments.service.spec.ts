import {
  BadRequestException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';
import { OrderStatus, PaymentStatus } from '@biteroute/db';
import { PaymentsService } from './payments.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('PaymentsService (Razorpay HMAC, webhooks & COD)', () => {
  const keySecret = 'test_rzp_secret_12345';
  const webhookSecret = 'test_webhook_secret_67890';
  let service: PaymentsService;
  let prisma: any;
  let notifications: { createEvent: jest.Mock };

  beforeEach(() => {
    prisma = {
      payment: { findFirst: jest.fn(), findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
      order: { findFirst: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
      orderEvent: { create: jest.fn() },
      refund: { aggregate: jest.fn(), findFirst: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
      webhookEvent: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
      platformSetting: { findUnique: jest.fn() },
      $transaction: jest.fn((cb: any) => cb(prisma)),
    };
    const config = {
      get: jest.fn((key: string) => {
        if (key === 'RAZORPAY_KEY_ID') return 'rzp_test_123456';
        if (key === 'RAZORPAY_KEY_SECRET') return keySecret;
        if (key === 'RAZORPAY_WEBHOOK_SECRET') return webhookSecret;
        return undefined;
      }),
    } as unknown as ConfigService;
    notifications = { createEvent: jest.fn().mockResolvedValue({}) };
    service = new PaymentsService(
      prisma as PrismaService,
      config,
      notifications as unknown as NotificationsService,
    );
  });

  it('rejects invalid Razorpay checkout signature', async () => {
    prisma.payment.findFirst.mockResolvedValue({
      id: 'pay-1',
      orderId: 'ord-1',
      status: PaymentStatus.PENDING,
      order: { id: 'ord-1', status: OrderStatus.PENDING_PAYMENT, orderNumber: 'BR-1' },
    });

    await expect(
      service.verifyRazorpayPayment('u1', {
        orderId: 'ord-1',
        razorpayOrderId: 'order_abc',
        razorpayPaymentId: 'pay_xyz',
        razorpaySignature: 'tampered_signature',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('handles valid Razorpay signature and duplicate callback idempotently', async () => {
    const validSig = createHmac('sha256', keySecret)
      .update('order_abc|pay_xyz')
      .digest('hex');

    prisma.payment.findFirst.mockResolvedValue({
      id: 'pay-1',
      orderId: 'ord-1',
      status: PaymentStatus.PENDING,
      order: { id: 'ord-1', status: OrderStatus.PENDING_PAYMENT, orderNumber: 'BR-1', restaurant: null },
    });
    prisma.payment.update.mockResolvedValue({ id: 'pay-1', status: PaymentStatus.CAPTURED });
    prisma.order.findUnique.mockResolvedValue({ id: 'ord-1', status: OrderStatus.PENDING_PAYMENT });
    prisma.order.update.mockResolvedValue({ id: 'ord-1', status: OrderStatus.PLACED });

    const first = await service.verifyRazorpayPayment('u1', {
      orderId: 'ord-1',
      razorpayOrderId: 'order_abc',
      razorpayPaymentId: 'pay_xyz',
      razorpaySignature: validSig,
    });
    expect(first.verified).toBe(true);
    expect(first.alreadyProcessed).toBe(false);

    prisma.payment.findFirst.mockResolvedValue({
      id: 'pay-1',
      status: PaymentStatus.CAPTURED,
      order: { id: 'ord-1', status: OrderStatus.PLACED },
    });
    const dup = await service.verifyRazorpayPayment('u1', {
      orderId: 'ord-1',
      razorpayOrderId: 'order_abc',
      razorpayPaymentId: 'pay_xyz',
      razorpaySignature: validSig,
    });
    expect(dup.alreadyProcessed).toBe(true);
  });

  it('rejects tampered webhook signature', async () => {
    const raw = Buffer.from(JSON.stringify({ event: 'payment.captured' }));
    await expect(service.handleWebhook(raw, 'bad_sig', 'evt_1')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('ignores already-processed duplicate webhook events', async () => {
    const raw = Buffer.from(JSON.stringify({ event: 'payment.captured' }));
    const sig = createHmac('sha256', webhookSecret).update(raw).digest('hex');
    prisma.webhookEvent.findUnique.mockResolvedValue({
      id: 'we-1',
      processedAt: new Date(),
    });

    const res = await service.handleWebhook(raw, sig, 'evt_dup');
    expect(res.duplicate).toBe(true);
  });

  it('blocks COD when cod_config is disabled', async () => {
    prisma.platformSetting.findUnique.mockResolvedValue({ value: { enabled: false } });
    await expect(service.selectCodPayment('u1', 'ord-1')).rejects.toThrow(
      UnprocessableEntityException,
    );
  });

  it('blocks partial refund exceeding remaining refundable balance', async () => {
    prisma.payment.findUnique.mockResolvedValue({
      id: 'pay-1',
      status: PaymentStatus.CAPTURED,
      providerPaymentId: 'pay_rzp_1',
      amount: 500,
    });
    prisma.refund.aggregate.mockResolvedValue({ _sum: { amount: 300 } });

    await expect(
      service.initiateRefund('admin-1', 'pay-1', {
        amount: 250,
        reason: 'Over-refund test',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
