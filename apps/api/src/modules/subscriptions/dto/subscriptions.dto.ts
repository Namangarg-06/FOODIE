import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { ApprovalStatus } from '@biteroute/db';

export class CreateSubscriptionDto {
  @IsUUID()
  subscriptionPlanId!: string;

  @IsUUID()
  addressId!: string;

  @IsDateString()
  startDate!: string;
}

export class SkipMealDto {
  @IsOptional()
  @IsString()
  @MaxLength(250)
  reason?: string;
}

export class PauseSubscriptionDto {
  @IsDateString()
  pausedFrom!: string;

  @IsDateString()
  pausedUntil!: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  reason?: string;
}

export class DeclareHolidayDto {
  @IsDateString()
  holidayDate!: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  reason?: string;
}

export class ApproveSubscriptionPlanDto {
  @IsEnum(ApprovalStatus)
  status!: ApprovalStatus;
}
