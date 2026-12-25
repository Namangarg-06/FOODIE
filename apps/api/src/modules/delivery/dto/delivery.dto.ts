import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PartnerDocumentType, VehicleType } from '@biteroute/db';

export class AvailabilityDto {
  @IsBoolean()
  isOnline!: boolean;
}

export class UpdateLocationConsentDto {
  @IsBoolean()
  locationConsentGranted!: boolean;
}

export class UpdateDeliveryProfileDto {
  @IsOptional()
  @IsEnum(VehicleType)
  vehicleType?: VehicleType;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  vehicleNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  licenseNumber?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  profilePhotoUrl?: string;
}

export class UpdateRiderBankDetailsDto {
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

export class SubmitDeliveryDocumentDto {
  @IsEnum(PartnerDocumentType)
  docType!: PartnerDocumentType;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  documentNumber?: string;

  @IsUrl({ require_tld: false })
  fileUrl!: string;
}

export class ConfirmPickupDto {
  @IsOptional()
  @Matches(/^\d{4,6}$/, { message: 'Pickup OTP must be 4-6 digits' })
  pickupOtp?: string;
}

export class CompleteDeliveryDto {
  @Matches(/^\d{4,6}$/, {
    message: 'Customer delivery OTP is required (4-6 digits)',
  })
  deliveryOtp!: string;
}

export class ReportFailedDeliveryDto {
  @IsString()
  @MinLength(4)
  @MaxLength(300)
  reason!: string;
}

export class UpdateRiderLocationDto {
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
  @Min(0)
  @Max(360)
  heading?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(200)
  speedKmh?: number;

  @IsOptional()
  @IsString()
  assignmentId?: string;
}
