import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationChannel, Prisma } from '@biteroute/db';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Persists an in-app notification event AND checks notification preferences
   * so promotional/offer pushes are NEVER sent to opted-out users!
   * Real FCM delivery activates only when Firebase env credentials are configured.
   */
  async createEvent(params: {
    userId: string;
    title: string;
    body: string;
    type: string;
    data?: Record<string, unknown>;
    channel?: NotificationChannel;
  }) {
    const isPromo =
      params.type.startsWith('PROMO_') || params.type.startsWith('OFFER_');

    if (isPromo) {
      const prefs = await this.prisma.notificationPreference.findUnique({
        where: { userId: params.userId },
      });
      // Opt-in privacy default: block promotional alerts unless explicitly opted in
      if (!prefs || (params.type.startsWith('PROMO_') && !prefs.promoAlerts) || (params.type.startsWith('OFFER_') && !prefs.offerAlerts)) {
        return { skipped: true, reason: 'USER_OPTED_OUT_OF_PROMOTIONS' };
      }
    }

    const fcmConfigured = Boolean(
      this.configService.get<string>('FIREBASE_PROJECT_ID') &&
        !this.configService.get<string>('FIREBASE_PROJECT_ID')?.includes('replace_me'),
    );

    if (!fcmConfigured && params.channel === NotificationChannel.PUSH_FCM) {
      this.logger.warn(
        `FCM not configured; stored in-app notification for type=${params.type} without claiming push delivery.`,
      );
    }

    return this.prisma.notification.create({
      data: {
        userId: params.userId,
        title: params.title,
        body: params.body,
        type: params.type,
        channel: fcmConfigured
          ? params.channel ?? NotificationChannel.IN_APP
          : NotificationChannel.IN_APP,
        data: params.data as Prisma.InputJsonValue | undefined,
        sentAt: new Date(),
      },
    });
  }

  async getPreferences(userId: string) {
    return this.prisma.notificationPreference.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });
  }

  async updatePreferences(
    userId: string,
    dto: {
      orderUpdates?: boolean;
      subscriptionNotes?: boolean;
      promoAlerts?: boolean;
      offerAlerts?: boolean;
      referralAlerts?: boolean;
    },
  ) {
    return this.prisma.notificationPreference.upsert({
      where: { userId },
      update: dto,
      create: { userId, ...dto },
    });
  }
}
