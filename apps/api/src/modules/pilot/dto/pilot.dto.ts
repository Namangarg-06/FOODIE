import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  AlertSeverity,
  AlertStatus,
  LeadStage,
  PilotFeedbackCategory,
} from '@biteroute/db';

export enum OperatingMode {
  INTERNAL_TESTING = 'INTERNAL_TESTING',
  LIMITED_PILOT = 'LIMITED_PILOT',
  PUBLIC_LAUNCH = 'PUBLIC_LAUNCH',
}

export class CreateDeliveryZoneDto {
  @IsString()
  @MaxLength(120)
  name!: string;

  @IsString()
  @MaxLength(40)
  code!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  state?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  centerLat!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  centerLng!: number;

  @IsOptional()
  @IsObject()
  boundaryGeoJson?: Record<string, unknown>;

  @Type(() => Number)
  @IsNumber()
  @Min(0.5)
  @Max(30)
  deliveryRadiusKm!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  baseDeliveryFee!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  perKmFee!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minOrderAmount!: number;

  @Type(() => Number)
  @IsInt()
  @Min(10)
  @Max(120)
  estimatedDeliveryMins!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(3)
  peakMultiplier?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  subscriptionFeeFlat?: number;

  @IsOptional()
  @IsBoolean()
  isServiceAvailable?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateDeliveryZoneDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.5)
  @Max(30)
  deliveryRadiusKm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  baseDeliveryFee?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  perKmFee?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minOrderAmount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(10)
  @Max(120)
  estimatedDeliveryMins?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(3)
  peakMultiplier?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  subscriptionFeeFlat?: number;

  @IsOptional()
  @IsBoolean()
  isServiceAvailable?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ToggleZoneDto {
  @IsBoolean()
  isActive!: boolean;
}

export class UpdateOperatingModeDto {
  @IsEnum(OperatingMode)
  mode!: OperatingMode;

  @IsBoolean()
  confirmApproval!: boolean;

  @IsOptional()
  @IsObject()
  checklist?: Record<string, boolean>;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class CreateRestaurantLeadDto {
  @IsString()
  @MaxLength(160)
  businessName!: string;

  @IsString()
  @MaxLength(60)
  category!: string;

  @IsString()
  @MaxLength(120)
  ownerName!: string;

  @IsString()
  @MaxLength(20)
  contactPhone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  contactEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  address?: string;

  @IsOptional()
  @IsUUID()
  zoneId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  proposedCommissionPercent?: number;

  @IsOptional()
  @IsDateString()
  followUpAt?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateRestaurantLeadDto {
  @IsOptional()
  @IsEnum(LeadStage)
  stage?: LeadStage;

  @IsOptional()
  @IsUUID()
  zoneId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  proposedCommissionPercent?: number;

  @IsOptional()
  @IsBoolean()
  fssaiVerified?: boolean;

  @IsOptional()
  @IsBoolean()
  menuCollected?: boolean;

  @IsOptional()
  @IsBoolean()
  bankVerified?: boolean;

  @IsOptional()
  @IsBoolean()
  agreementSigned?: boolean;

  @IsOptional()
  @IsDateString()
  followUpAt?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpsertRiderOnboardingDto {
  @IsOptional()
  @IsUUID()
  zoneId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  emergencyContactName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  emergencyContactPhone?: string;

  @IsOptional()
  @IsBoolean()
  agreementSigned?: boolean;

  @IsOptional()
  @IsBoolean()
  trainingCompleted?: boolean;

  @IsOptional()
  @IsObject()
  trainingChecklist?: Record<string, boolean>;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateAlertStatusDto {
  @IsEnum(AlertStatus)
  status!: AlertStatus;

  @IsOptional()
  @IsEnum(AlertSeverity)
  severity?: AlertSeverity;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class CalculateUnitEconomicsDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  subtotal!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  deliveryChargeToCustomer!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  platformFee!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  taxAmount!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  commissionPercent!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  riderPayout!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(10)
  gatewayFeePercent!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  platformDiscountShare!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  partnerDiscountShare!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  refundAmount?: number;
}

export class UpdatePilotTargetsDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  targetRestaurants!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  targetRiders!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  targetCustomers!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  targetFirstOrders!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  targetRepeatRatePercent!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  maxCancellationRatePercent!: number;

  @Type(() => Number)
  @IsInt()
  @Min(10)
  @Max(120)
  targetAvgDeliveryMins!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  targetAvgOrderValue!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  targetContributionPerOrder!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  targetSubscriptionRenewalPercent!: number;
}

export class UpdatePilotBudgetDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  cloudAndHosting!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  marketing!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  restaurantAcquisition!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  deliveryOperations!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  customerSupport!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  paymentGatewayFixed!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  refundsAndPromotions!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  legalAndCompliance!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  miscellaneous!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  assumedContributionPerOrder!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  assumedMonthlyOrders!: number;
}

export class CreatePilotFeedbackDto {
  @IsOptional()
  @IsUUID()
  orderId?: string;

  @IsEnum(PilotFeedbackCategory)
  category!: PilotFeedbackCategory;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @IsString()
  @MaxLength(1000)
  comment!: string;
}
