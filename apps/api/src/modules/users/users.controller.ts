import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Patch,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { FoodType } from '@biteroute/db';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import { hashSecret, verifySecret } from '../../common/utils/password.util';
import { PrismaService } from '../../prisma/prisma.service';

class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @Matches(/^\+?[1-9]\d{7,14}$/, { message: 'Phone must be a valid international number' })
  phone?: string;

  @IsOptional()
  @IsEnum(FoodType)
  dietPreference?: FoodType;
}

class ChangePasswordDto {
  @IsString()
  @MinLength(1)
  currentPassword!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  newPassword!: string;
}

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get authenticated user profile (never exposes password hash)' })
  getMe(@CurrentUser() user: AuthUser) {
    return this.prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        isVerified: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
        createdAt: true,
        updatedAt: true,
        customerProfile: true,
        restaurantPartner: {
          select: {
            id: true,
            businessName: true,
            approvalStatus: true,
            rejectionReason: true,
          },
        },
        deliveryPartner: {
          select: {
            id: true,
            vehicleType: true,
            approvalStatus: true,
            rejectionReason: true,
            isOnline: true,
          },
        },
      },
    });
  }

  @Patch('me')
  @ApiOperation({
    summary: 'Update own profile (changing email or phone resets verification timestamp)',
  })
  async updateMe(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    const normalizedEmail = dto.email?.trim().toLowerCase();
    const trimmedPhone = dto.phone?.trim();

    if (normalizedEmail && normalizedEmail !== user.email) {
      const taken = await this.prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });
      if (taken) {
        throw new ConflictException('Email is already registered to another account.');
      }
    }

    if (trimmedPhone && trimmedPhone !== user.phone) {
      const taken = await this.prisma.user.findUnique({
        where: { phone: trimmedPhone },
        select: { id: true },
      });
      if (taken) {
        throw new ConflictException('Phone number is already registered to another account.');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: user.id },
        data: {
          ...(dto.fullName ? { fullName: dto.fullName.trim() } : {}),
          ...(normalizedEmail && normalizedEmail !== user.email
            ? { email: normalizedEmail, emailVerifiedAt: null }
            : {}),
          ...(trimmedPhone && trimmedPhone !== user.phone
            ? { phone: trimmedPhone, phoneVerifiedAt: null }
            : {}),
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          emailVerifiedAt: true,
          phoneVerifiedAt: true,
          updatedAt: true,
        },
      });

      if (dto.dietPreference) {
        await tx.customerProfile.upsert({
          where: { userId: user.id },
          update: { dietPreference: dto.dietPreference },
          create: { userId: user.id, dietPreference: dto.dietPreference },
        });
      }

      return updated;
    });
  }

  @Patch('me/change-password')
  @ApiOperation({ summary: 'Change password and revoke all active refresh sessions' })
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
  ) {
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must be different from your current password.',
      );
    }

    const record = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, passwordHash: true },
    });
    if (!record) {
      throw new UnauthorizedException('User not found.');
    }

    const isValid = await verifySecret(dto.currentPassword, record.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Current password is incorrect.');
    }

    const newHash = await hashSecret(dto.newPassword);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      });
      await tx.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });

    return { passwordChanged: true };
  }
}
