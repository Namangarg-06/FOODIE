import { Type } from 'class-transformer';
import {
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateRazorpayOrderDto {
  @IsUUID()
  orderId!: string;
}

export class VerifyRazorpayPaymentDto {
  @IsUUID()
  orderId!: string;

  @IsString()
  razorpayOrderId!: string;

  @IsString()
  razorpayPaymentId!: string;

  @IsString()
  razorpaySignature!: string;
}

export class SelectCodPaymentDto {
  @IsUUID()
  orderId!: string;
}

export class InitiateRefundDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  amount?: number;

  @IsString()
  @MinLength(4)
  @MaxLength(300)
  reason!: string;
}
