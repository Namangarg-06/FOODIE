import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus } from '@biteroute/db';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

const MAX_REVIEW_EDITS = 2;

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  listByRestaurant(restaurantId: string) {
    return this.prisma.review.findMany({
      where: { restaurantId, isVisible: true },
      select: {
        id: true,
        restaurantRating: true,
        foodQualityRating: true,
        packagingRating: true,
        valueRating: true,
        deliveryRating: true,
        comment: true,
        photoUrls: true,
        partnerReply: true,
        partnerRepliedAt: true,
        createdAt: true,
        customer: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async submitReview(
    customerId: string,
    dto: {
      orderId: string;
      restaurantRating: number;
      foodQualityRating?: number;
      packagingRating?: number;
      valueRating?: number;
      deliveryRating?: number;
      behaviourRating?: number;
      comment?: string;
      photoUrls?: string[];
    },
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id: dto.orderId, customerId },
      include: {
        deliveryAssignment: { select: { deliveryPartnerId: true } },
        review: { select: { id: true } },
      },
    });
    if (!order) throw new NotFoundException('Order not found.');
    if (order.status !== OrderStatus.DELIVERED) {
      throw new BadRequestException('Only DELIVERED orders can be reviewed.');
    }
    if (order.review) {
      throw new ConflictException(
        'You have already submitted a review for this order. Use edit instead.',
      );
    }

    const created = await this.prisma.review.create({
      data: {
        orderId: order.id,
        customerId,
        restaurantId: order.restaurantId,
        deliveryPartnerId: order.deliveryAssignment?.deliveryPartnerId ?? null,
        restaurantRating: dto.restaurantRating,
        foodQualityRating: dto.foodQualityRating,
        packagingRating: dto.packagingRating,
        valueRating: dto.valueRating,
        deliveryRating: dto.deliveryRating,
        behaviourRating: dto.behaviourRating,
        comment: dto.comment?.trim(),
        photoUrls: dto.photoUrls ?? [],
      },
    });

    await this.recalculateAverages(
      order.restaurantId,
      order.deliveryAssignment?.deliveryPartnerId ?? null,
    );
    return created;
  }

  async editReview(
    customerId: string,
    reviewId: string,
    dto: { restaurantRating?: number; deliveryRating?: number; comment?: string },
  ) {
    const review = await this.prisma.review.findFirst({
      where: { id: reviewId, customerId },
    });
    if (!review) throw new NotFoundException('Review not found.');
    if (review.editCount >= MAX_REVIEW_EDITS) {
      throw new BadRequestException(
        `Reviews can only be edited up to ${MAX_REVIEW_EDITS} times.`,
      );
    }

    const updated = await this.prisma.review.update({
      where: { id: review.id },
      data: {
        ...(dto.restaurantRating !== undefined
          ? { restaurantRating: dto.restaurantRating }
          : {}),
        ...(dto.deliveryRating !== undefined
          ? { deliveryRating: dto.deliveryRating }
          : {}),
        ...(dto.comment !== undefined ? { comment: dto.comment.trim() } : {}),
        editCount: { increment: 1 },
      },
    });

    await this.recalculateAverages(review.restaurantId, review.deliveryPartnerId);
    return updated;
  }

  async partnerReply(partnerUserId: string, reviewId: string, reply: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
      include: {
        restaurant: { select: { partner: { select: { userId: true } } } },
      },
    });
    if (!review) throw new NotFoundException('Review not found.');
    if (review.restaurant.partner.userId !== partnerUserId) {
      throw new ForbiddenException(
        'You can only reply to reviews for your own restaurant.',
      );
    }

    const updated = await this.prisma.review.update({
      where: { id: review.id },
      data: { partnerReply: reply.trim(), partnerRepliedAt: new Date() },
    });

    await this.notifications.createEvent({
      userId: review.customerId,
      title: 'Restaurant Replied to Your Review',
      body: 'The restaurant responded to your recent review.',
      type: 'REVIEW_REPLY_RECEIVED',
      data: { reviewId: review.id },
    });
    return updated;
  }

  async reportReview(reporterId: string, reviewId: string, reason: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
      select: { id: true },
    });
    if (!review) throw new NotFoundException('Review not found.');
    return this.prisma.reviewReport.create({
      data: { reviewId, reporterId, reason: reason.trim() },
    });
  }

  async moderateReview(
    adminId: string,
    reviewId: string,
    isVisible: boolean,
    reason?: string,
  ) {
    const updated = await this.prisma.review.update({
      where: { id: reviewId },
      data: { isVisible, moderationReason: reason?.trim() ?? null },
    });
    await this.recalculateAverages(updated.restaurantId, updated.deliveryPartnerId);
    await this.prisma.adminAuditLog.create({
      data: {
        adminId,
        action: isVisible ? 'REVIEW_RESTORED' : 'REVIEW_HIDDEN',
        entityType: 'REVIEW',
        entityId: reviewId,
        metadata: { reason },
      },
    });
    return updated;
  }

  listReportedReviews() {
    return this.prisma.reviewReport.findMany({
      include: {
        review: {
          select: {
            id: true,
            restaurantRating: true,
            comment: true,
            isVisible: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  private async recalculateAverages(
    restaurantId: string,
    deliveryPartnerId: string | null,
  ) {
    const restAgg = await this.prisma.review.aggregate({
      where: { restaurantId, isVisible: true },
      _avg: { restaurantRating: true },
      _count: { _all: true },
    });
    await this.prisma.restaurant.update({
      where: { id: restaurantId },
      data: {
        avgRating: Number((restAgg._avg.restaurantRating ?? 0).toFixed(2)),
        ratingCount: restAgg._count._all,
      },
    });

    if (deliveryPartnerId) {
      const riderAgg = await this.prisma.review.aggregate({
        where: {
          deliveryPartnerId,
          isVisible: true,
          deliveryRating: { not: null },
        },
        _avg: { deliveryRating: true },
        _count: { deliveryRating: true },
      });
      await this.prisma.deliveryPartner.update({
        where: { id: deliveryPartnerId },
        data: {
          avgRating: Number((riderAgg._avg.deliveryRating ?? 0).toFixed(2)),
          ratingCount: riderAgg._count.deliveryRating,
        },
      });
    }
  }
}
