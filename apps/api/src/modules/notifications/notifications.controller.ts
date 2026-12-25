import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { AppType, DevicePlatform } from '@biteroute/db';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from './notifications.service';

class RegisterDeviceTokenDto {
  @IsString()
  fcmToken!: string;

  @IsEnum(DevicePlatform)
  platform!: DevicePlatform;

  @IsEnum(AppType)
  appType!: AppType;
}

class UpdatePreferencesDto {
  @IsOptional()
  @IsBoolean()
  orderUpdates?: boolean;

  @IsOptional()
  @IsBoolean()
  subscriptionNotes?: boolean;

  @IsOptional()
  @IsBoolean()
  promoAlerts?: boolean;

  @IsOptional()
  @IsBoolean()
  offerAlerts?: boolean;

  @IsOptional()
  @IsBoolean()
  referralAlerts?: boolean;
}

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List notification history for authenticated user' })
  list(@CurrentUser() user: AuthUser) {
    return this.prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark a notification as read' })
  async markRead(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.prisma.notification.updateMany({
      where: { id, userId: user.id },
      data: { isRead: true, readAt: new Date() },
    });
    return { read: true };
  }

  @Get('preferences')
  @ApiOperation({ summary: 'Get notification opt-in preferences' })
  getPreferences(@CurrentUser() user: AuthUser) {
    return this.notificationsService.getPreferences(user.id);
  }

  @Patch('preferences')
  @ApiOperation({ summary: 'Update order/subscription/promo/offer/referral preferences' })
  updatePreferences(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.notificationsService.updatePreferences(user.id, dto);
  }

  @Post('device-token')
  @ApiOperation({ summary: 'Register or refresh Firebase Cloud Messaging (FCM) token' })
  registerDeviceToken(
    @CurrentUser() user: AuthUser,
    @Body() dto: RegisterDeviceTokenDto,
  ) {
    return this.prisma.deviceToken.upsert({
      where: { fcmToken: dto.fcmToken },
      update: {
        userId: user.id,
        platform: dto.platform,
        appType: dto.appType,
        lastActiveAt: new Date(),
      },
      create: {
        userId: user.id,
        fcmToken: dto.fcmToken,
        platform: dto.platform,
        appType: dto.appType,
      },
    });
  }
}
