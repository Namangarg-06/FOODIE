import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  DiscountType,
  FoodType,
  MealSlot,
  OrderStatus,
  PartnerDocumentType,
  RestaurantType,
  SubscriptionDurationType,
} from '@biteroute/db';

export class UpdatePartnerProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  businessName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  ownerPanNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  gstNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  fssaiNumber?: string;
}

export class UpdateBankDetailsDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  bankAccountName!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(40)
  bankAccountNumber!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(20)
  bankIfscCode!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  bankName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  upiId?: string;
}

export class SubmitPartnerDocumentDto {
  @IsEnum(PartnerDocumentType)
  docType!: PartnerDocumentType;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  documentNumber?: string;

  @IsUrl({ require_tld: false })
  fileUrl!: string;
}

export class CreateRestaurantDto {
  @ApiProperty({ example: 'Spice Courtyard' })
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name!: string;

  @IsEnum(RestaurantType)
  restaurantType!: RestaurantType;

  @IsOptional()
  @IsString()
  @MaxLength(600)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isPureVeg?: boolean;

  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(120)
  @IsOptional()
  prepTimeMins?: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  minimumOrderAmount?: number;

  @IsString()
  @MaxLength(255)
  addressLine!: string;

  @IsString()
  @MaxLength(100)
  city!: string;

  @IsString()
  @MaxLength(100)
  state!: string;

  @IsString()
  @MaxLength(20)
  postalCode!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  opensAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  closesAt?: string;
}

export class UpdateRestaurantDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(600)
  description?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  logoUrl?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  bannerUrl?: string;

  @IsOptional()
  @IsBoolean()
  isPureVeg?: boolean;

  @IsOptional()
  @IsBoolean()
  isDeliveryEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  isTemporarilyClosed?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(120)
  prepTimeMins?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minimumOrderAmount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  opensAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5)
  closesAt?: string;

  @IsOptional()
  @IsBoolean()
  isOpen?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  addressLine?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;
}

export class CreateCategoryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateCategoryDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class ReorderCategoriesDto {
  @IsArray()
  @IsString({ each: true })
  orderedCategoryIds!: string[];
}

export class CustomizationOptionInputDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  priceDelta!: number;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class CreateCustomizationGroupDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minSelect?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxSelect?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CustomizationOptionInputDto)
  options!: CustomizationOptionInputDto[];
}

export class CreateMenuItemDto {
  @IsString()
  categoryId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  imageUrl?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  basePrice!: number;

  @IsEnum(FoodType)
  foodType!: FoodType;

  @IsOptional()
  @IsBoolean()
  isRecommended?: boolean;

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(120)
  prepTimeMins?: number;
}

export class UpdateMenuItemDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  imageUrl?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  basePrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  discountedPrice?: number;

  @IsOptional()
  @IsBoolean()
  isBestseller?: boolean;

  @IsOptional()
  @IsEnum(FoodType)
  foodType?: FoodType;

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @IsOptional()
  @IsBoolean()
  isRecommended?: boolean;
}

export class AcceptOrderDto {
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(120)
  estimatedPrepMins!: number;
}

export class RejectOrderDto {
  @IsString()
  @MinLength(3)
  @MaxLength(250)
  reason!: string;
}

export class UpdatePartnerOrderStatusDto {
  @IsEnum(OrderStatus)
  status!: OrderStatus;
}

export class CreatePartnerOfferDto {
  @IsString()
  restaurantId!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(40)
  code!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(120)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string;

  @IsEnum(DiscountType)
  discountType!: DiscountType;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  discountValue!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  maxDiscount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minOrderAmount?: number;

  @IsDateString()
  startsAt!: string;

  @IsDateString()
  endsAt!: string;
}

export class ToggleOfferDto {
  @IsBoolean()
  isActive!: boolean;
}

export class CreateMessProviderDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isPureVeg?: boolean;

  @IsString()
  @MaxLength(255)
  addressLine!: string;

  @IsString()
  @MaxLength(100)
  city!: string;

  @IsString()
  @MaxLength(100)
  state!: string;

  @IsString()
  @MaxLength(20)
  postalCode!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(30)
  deliveryRadiusKm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5000)
  subscriptionCapacity?: number;
}

export class CreateMealPlanDto {
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  description?: string;

  @IsEnum(FoodType)
  foodType!: FoodType;

  @IsArray()
  @IsEnum(MealSlot, { each: true })
  mealSlots!: MealSlot[];

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  baseDailyPrice!: number;
}

export class CreateSubscriptionPlanDto {
  @IsString()
  mealPlanId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(140)
  name!: string;

  @IsEnum(SubscriptionDurationType)
  durationType!: SubscriptionDurationType;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(90)
  durationDays!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  price!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(30)
  maxSkipMeals?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(30)
  @Max(1440)
  skipCutoffMinutes?: number;

  @IsArray()
  @IsInt({ each: true })
  deliveryDaysOfWeek!: number[];
}

export class UpsertDailyMenuDto {
  @ApiProperty({ example: '2026-12-27' })
  @IsDateString()
  menuDate!: string;

  @IsEnum(MealSlot)
  mealSlot!: MealSlot;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(500)
  itemsDescription!: string;

  @IsEnum(FoodType)
  foodType!: FoodType;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
