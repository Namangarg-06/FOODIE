import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  RawBodyRequest,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { UserRole } from '@biteroute/db';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateRazorpayOrderDto,
  InitiateRefundDto,
  SelectCodPaymentDto,
  VerifyRazorpayPaymentDto,
} from './dto/payments.dto';
import { PaymentsService } from './payments.service';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly paymentsService: PaymentsService,
  ) {}

  @ApiBearerAuth()
  @Roles(UserRole.CUSTOMER)
  @Get('my')
  @ApiOperation({ summary: 'List authenticated customer payment & refund history' })
  listMine(@CurrentUser() user: AuthUser) {
    return this.prisma.payment.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        orderId: true,
        subscriptionId: true,
        provider: true,
        amount: true,
        currency: true,
        status: true,
        method: true,
        capturedAt: true,
        createdAt: true,
        refunds: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  @ApiBearerAuth()
  @Roles(UserRole.CUSTOMER)
  @Post('razorpay/order')
  @ApiOperation({ summary: 'Create Razorpay order (test mode; returns public keyId only)' })
  createRazorpayOrder(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateRazorpayOrderDto,
  ) {
    return this.paymentsService.createRazorpayOrder(user.id, dto.orderId);
  }

  @ApiBearerAuth()
  @Roles(UserRole.CUSTOMER)
  @Post('razorpay/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify Razorpay payment signature (HMAC-SHA256, idempotent)' })
  verifyRazorpayPayment(
    @CurrentUser() user: AuthUser,
    @Body() dto: VerifyRazorpayPaymentDto,
  ) {
    return this.paymentsService.verifyRazorpayPayment(user.id, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.CUSTOMER)
  @Post('cod')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Select Cash on Delivery (only when enabled & eligible)' })
  selectCod(
    @CurrentUser() user: AuthUser,
    @Body() dto: SelectCodPaymentDto,
  ) {
    return this.paymentsService.selectCodPayment(user.id, dto.orderId);
  }

  @Public()
  @Post('webhooks/razorpay')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Razorpay webhook receiver (raw-body HMAC verification & idempotent)' })
  handleRazorpayWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-razorpay-signature') signature?: string,
    @Headers('x-razorpay-event-id') eventId?: string,
  ) {
    return this.paymentsService.handleWebhook(req.rawBody, signature, eventId);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post(':paymentId/refund')
  @ApiOperation({ summary: 'Admin: initiate Razorpay refund & write audit log' })
  initiateRefund(
    @CurrentUser() admin: AuthUser,
    @Param('paymentId') paymentId: string,
    @Body() dto: InitiateRefundDto,
  ) {
    return this.paymentsService.initiateRefund(admin.id, paymentId, dto);
  }
}
