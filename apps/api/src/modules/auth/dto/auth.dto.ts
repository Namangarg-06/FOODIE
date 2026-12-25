import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { VehicleType, VerificationPurpose } from '@biteroute/db';

const PHONE_REGEX = /^\+?[1-9]\d{7,14}$/;

export class RegisterCustomerDto {
  @ApiProperty({ example: 'Aarav Sharma' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;

  @ApiPropertyOptional({ example: 'aarav@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  @IsOptional()
  @Matches(PHONE_REGEX, { message: 'Phone must be a valid international phone number' })
  phone?: string;

  @ApiProperty({ minLength: 8, example: 'StrongPass@123' })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;
}

export class RegisterRestaurantPartnerDto extends RegisterCustomerDto {
  @ApiProperty({ example: 'Spice Courtyard Hospitality' })
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  businessName!: string;

  @ApiPropertyOptional({ example: 'ABCDE1234F' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  ownerPanNumber?: string;

  @ApiPropertyOptional({ example: '22ABCDE1234F1Z5' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  gstNumber?: string;

  @ApiPropertyOptional({ example: '11223344556677' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  fssaiNumber?: string;
}

export class RegisterDeliveryPartnerDto extends RegisterCustomerDto {
  @ApiProperty({ enum: VehicleType, example: VehicleType.SCOOTER })
  @IsEnum(VehicleType)
  vehicleType!: VehicleType;

  @ApiPropertyOptional({ example: 'KA01AB1234' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  vehicleNumber?: string;

  @ApiPropertyOptional({ example: 'KA01 20200012345' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  licenseNumber?: string;
}

export class LoginDto {
  @ApiProperty({ example: 'aarav@example.com' })
  @IsString()
  identifier!: string; // email or phone

  @ApiProperty({ example: 'StrongPass@123' })
  @IsString()
  @MinLength(1)
  password!: string;

  @ApiPropertyOptional({ example: 'Pixel 8 / Android 15' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  deviceInfo?: string;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  refreshToken!: string;
}

export class LogoutDto {
  @ApiPropertyOptional({
    description: 'If provided, revokes only this session. If omitted, revokes all sessions.',
  })
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class RequestOtpDto {
  @ApiProperty({ example: 'aarav@example.com', description: 'Registered email or phone number' })
  @IsString()
  target!: string;

  @ApiProperty({ enum: VerificationPurpose })
  @IsEnum(VerificationPurpose)
  purpose!: VerificationPurpose;
}

export class VerifyOtpDto {
  @ApiProperty({ example: 'aarav@example.com' })
  @IsString()
  target!: string;

  @ApiProperty({ enum: VerificationPurpose })
  @IsEnum(VerificationPurpose)
  purpose!: VerificationPurpose;

  @ApiProperty({ example: '123456' })
  @Matches(/^\d{6}$/, { message: 'OTP must be a 6-digit numeric code' })
  code!: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'aarav@example.com' })
  @IsString()
  identifier!: string;
}

export class ResetPasswordDto {
  @ApiProperty({ example: 'aarav@example.com' })
  @IsString()
  identifier!: string;

  @ApiProperty({ example: '123456' })
  @Matches(/^\d{6}$/, { message: 'OTP must be a 6-digit numeric code' })
  code!: string;

  @ApiProperty({ minLength: 8, example: 'NewStrongPass@456' })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  newPassword!: string;
}
