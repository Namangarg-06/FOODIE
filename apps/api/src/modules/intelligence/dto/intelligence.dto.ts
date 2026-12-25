import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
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
import { AdminHierarchyRole } from '@biteroute/db';

export class RecommendationsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng?: number;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  vegOnly?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxBudget?: number;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;
}

export class SmartSearchQueryDto {
  @IsString()
  @MaxLength(120)
  q!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  city?: string;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  vegOnly?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  sortBy?: 'relevance' | 'rating' | 'price_asc';
}

export class ScoreRidersDto {
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  restaurantLat!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  restaurantLng!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  customerLat!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  customerLng!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  maxGpsAgeMinutes?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  maxActiveOrdersPerRider?: number;
}

export class CreateCityDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsString()
  @MaxLength(40)
  code!: string;

  @IsString()
  @MaxLength(100)
  state!: string;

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
  taxConfig?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  pricingConfig?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  operatingRules?: Record<string, unknown>;
}

export class UpdateCityDto {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsObject()
  taxConfig?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  pricingConfig?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  operatingRules?: Record<string, unknown>;
}

export class AssignAdminRoleDto {
  @IsUUID()
  userId!: string;

  @IsEnum(AdminHierarchyRole)
  adminRole!: AdminHierarchyRole;

  @IsOptional()
  @IsUUID()
  cityId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];
}

export class PersonalizationConsentDto {
  @IsBoolean()
  allowPersonalization!: boolean;
}
