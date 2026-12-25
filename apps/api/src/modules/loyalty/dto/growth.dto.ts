import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { CampaignStatus, CampaignType, QrTargetType } from '@biteroute/db';

export class CreateCampaignDto {
  @IsString()
  @MaxLength(160)
  name!: string;

  @IsString()
  @MaxLength(220)
  objective!: string;

  @IsEnum(CampaignType)
  campaignType!: CampaignType;

  @IsString()
  @MaxLength(80)
  targetSegment!: string;

  @IsString()
  @MaxLength(80)
  channel!: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  budgetInr!: number;

  @IsBoolean()
  isPaid!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  discountCode?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  referralRewardInr?: number;
}

export class UpdateCampaignStatusDto {
  @IsEnum(CampaignStatus)
  status!: CampaignStatus;

  @IsOptional()
  @IsBoolean()
  confirmApproval?: boolean;
}

export class CreateQrCodeDto {
  @IsUUID()
  restaurantId!: string;

  @IsString()
  @MaxLength(120)
  label!: string;

  @IsEnum(QrTargetType)
  targetType!: QrTargetType;

  @IsString()
  @MaxLength(255)
  targetUrl!: string;

  @IsOptional()
  @IsUUID()
  campaignId?: string;
}

export class RestaurantBenefitDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  monthlyOrders!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  avgOrderValue!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  biterouteCommissionPercent!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  otherPlatformCommissionPercent!: number;
}

export class GrowthScenarioInputDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  monthlyOrders!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  avgOrderValue!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  commissionPercent!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  avgDeliveryRevenuePerOrder!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  avgRiderCostPerOrder!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  avgPromoCostPerOrder!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  gatewayFeePercent!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  subscriptionMonthlyNetRevenue!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  fixedMonthlyOperatingCost!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  monthlyMarketingSpend!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  assumedNewCustomers!: number;
}
