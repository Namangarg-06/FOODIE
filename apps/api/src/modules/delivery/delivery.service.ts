import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApprovalStatus,
  DeliveryStatus,
  DocumentStatus,
  OrderStatus,
  PartnerDocumentType,
  PayoutStatus,
} from '@biteroute/db';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CompleteDeliveryDto,
  ConfirmPickupDto,
  ReportFailedDeliveryDto,
  SubmitDeliveryDocumentDto,
  UpdateDeliveryProfileDto,
  UpdateRiderBankDetailsDto,
  UpdateRiderLocationDto,
} from './dto/delivery.dto';

const ALLOWED_DELIVERY_DOCS: PartnerDocumentType[] = [
  PartnerDocumentType.DRIVING_LICENSE,
  PartnerDocumentType.GOVERNMENT_ID,
  PartnerDocumentType.VEHICLE_RC,
  PartnerDocumentType.BANK_PROOF,
];

function maskAccountNumber(num?: string | null): string | null {
  if (!num) return null;
  if (num.length <= 4) return '****';
  return `${'*'.repeat(num.length - 4)}${num.slice(-4)}`;
}

@Injectable()
export class DeliveryService {
  constructor(private readonly prisma: PrismaService) {}

  private async getRiderOrThrow(userId: string) {
    const rider = await this.prisma.deliveryPartner.findUnique({
      where: { userId },
    });
    if (!rider) {
      throw new NotFoundException('Delivery partner profile not found.');
    }
    return rider;
  }

  private assertApproved(approvalStatus: ApprovalStatus) {
    if (approvalStatus !== ApprovalStatus.APPROVED) {
      throw new ForbiddenException(
        'Your delivery partner account must be approved by an admin before receiving or accepting orders.',
      );
    }
  }

  // ---------------------------------------------------------------------------
  // Profile, Bank, Consent & Documents
  // ---------------------------------------------------------------------------

  async getProfile(userId: string) {
    const profile = await this.prisma.deliveryPartner.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            fullName: true,
            email: true,
            phone: true,
            phoneVerifiedAt: true,
            isVerified: true,
          },
        },
        documents: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!profile) {
      throw new NotFoundException('Delivery partner profile not found.');
    }
    return {
      ...profile,
      bankAccountNumber: maskAccountNumber(profile.bankAccountNumber),
    };
  }

  async updateProfile(userId: string, dto: UpdateDeliveryProfileDto) {
    const rider = await this.getRiderOrThrow(userId);
    const updated = await this.prisma.deliveryPartner.update({
      where: { id: rider.id },
      data: {
        ...(dto.vehicleType ? { vehicleType: dto.vehicleType } : {}),
        ...(dto.vehicleNumber !== undefined
          ? { vehicleNumber: dto.vehicleNumber.trim().toUpperCase() }
          : {}),
        ...(dto.licenseNumber !== undefined
          ? { licenseNumber: dto.licenseNumber.trim().toUpperCase() }
          : {}),
        ...(dto.profilePhotoUrl !== undefined
          ? { profilePhotoUrl: dto.profilePhotoUrl }
          : {}),
      },
    });
    return {
      ...updated,
      bankAccountNumber: maskAccountNumber(updated.bankAccountNumber),
    };
  }

  async updateBankDetails(userId: string, dto: UpdateRiderBankDetailsDto) {
    const rider = await this.getRiderOrThrow(userId);
    const updated = await this.prisma.deliveryPartner.update({
      where: { id: rider.id },
      data: {
        bankAccountName: dto.bankAccountName.trim(),
        bankAccountNumber: dto.bankAccountNumber.trim(),
        bankIfscCode: dto.bankIfscCode.trim().toUpperCase(),
        bankName: dto.bankName.trim(),
        upiId: dto.upiId?.trim() ?? null,
      },
      select: {
        id: true,
        bankAccountName: true,
        bankAccountNumber: true,
        bankIfscCode: true,
        bankName: true,
        upiId: true,
        updatedAt: true,
      },
    });
    return {
      ...updated,
      bankAccountNumber: maskAccountNumber(updated.bankAccountNumber),
    };
  }

  async updateLocationConsent(userId: string, granted: boolean) {
    const rider = await this.getRiderOrThrow(userId);
    return this.prisma.deliveryPartner.update({
      where: { id: rider.id },
      data: {
        locationConsentGranted: granted,
        ...(!granted ? { isOnline: false } : {}),
      },
      select: { id: true, locationConsentGranted: true, isOnline: true },
    });
  }

  async submitDocument(userId: string, dto: SubmitDeliveryDocumentDto) {
    if (!ALLOWED_DELIVERY_DOCS.includes(dto.docType)) {
      throw new BadRequestException(
        `Invalid document type for delivery partner: ${dto.docType}`,
      );
    }
    const rider = await this.getRiderOrThrow(userId);
    return this.prisma.$transaction(async (tx) => {
      const doc = await tx.partnerDocument.create({
        data: {
          deliveryPartnerId: rider.id,
          docType: dto.docType,
          documentNumber: dto.documentNumber?.trim(),
          fileUrl: dto.fileUrl,
          status: DocumentStatus.PENDING,
        },
      });
      await tx.deliveryPartner.update({
        where: { id: rider.id },
        data: { approvalStatus: ApprovalStatus.UNDER_REVIEW },
      });
      return doc;
    });
  }

  async listDocuments(userId: string) {
    const rider = await this.getRiderOrThrow(userId);
    return this.prisma.partnerDocument.findMany({
      where: { deliveryPartnerId: rider.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ---------------------------------------------------------------------------
  // Availability & Dashboard
  // ---------------------------------------------------------------------------

  async toggleAvailability(userId: string, isOnline: boolean) {
    const rider = await this.getRiderOrThrow(userId);
    if (isOnline) {
      this.assertApproved(rider.approvalStatus);
      if (!rider.locationConsentGranted) {
        throw new BadRequestException(
          'Location sharing consent is required before going online.',
        );
      }
    }
    return this.prisma.deliveryPartner.update({
      where: { id: rider.id },
      data: { isOnline },
      select: { id: true, isOnline: true, approvalStatus: true, updatedAt: true },
    });
  }

  async getDashboard(userId: string) {
    const rider = await this.getRiderOrThrow(userId);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - 7);

    const [todayCompleted, weekCompleted, activeAssignment, availableOffers, confirmedPayout] =
      await Promise.all([
        this.prisma.deliveryAssignment.findMany({
          where: {
            deliveryPartnerId: rider.id,
            status: DeliveryStatus.DELIVERED,
            deliveredAt: { gte: startOfToday },
          },
          select: { riderEarning: true, tipAmount: true, incentiveAmount: true },
        }),
        this.prisma.deliveryAssignment.findMany({
          where: {
            deliveryPartnerId: rider.id,
            status: DeliveryStatus.DELIVERED,
            deliveredAt: { gte: startOfWeek },
          },
          select: { riderEarning: true, tipAmount: true, incentiveAmount: true },
        }),
        this.prisma.deliveryAssignment.findFirst({
          where: {
            deliveryPartnerId: rider.id,
            status: {
              in: [
                DeliveryStatus.ASSIGNED,
                DeliveryStatus.ARRIVED_AT_RESTAURANT,
                DeliveryStatus.PICKED_UP,
                DeliveryStatus.ARRIVED_AT_CUSTOMER,
              ],
            },
          },
          include: {
            order: {
              select: {
                id: true,
                orderNumber: true,
                status: true,
                deliveryAddressSnapshot: true,
                customerNotes: true,
                restaurant: { select: { name: true } },
                branch: { select: { addressLine: true, latitude: true, longitude: true, phone: true } },
              },
            },
          },
        }),
        rider.approvalStatus === ApprovalStatus.APPROVED && rider.isOnline
          ? this.prisma.deliveryAssignment.count({
              where: {
                deliveryPartnerId: null,
                status: { in: [DeliveryStatus.SEARCHING_RIDER, DeliveryStatus.OFFERED] },
                NOT: { rejectedByPartnerIds: { has: rider.id } },
              },
            })
          : Promise.resolve(0),
        this.prisma.riderPayoutSettlement.aggregate({
          where: { deliveryPartnerId: rider.id, status: PayoutStatus.PAID },
          _sum: { netPayoutAmount: true },
        }),
      ]);

    const sumEarnings = (rows: typeof todayCompleted) =>
      Math.round(
        rows.reduce(
          (s, r) =>
            s + Number(r.riderEarning) + Number(r.tipAmount) + Number(r.incentiveAmount),
          0,
        ) * 100,
      ) / 100;

    return {
      approvalStatus: rider.approvalStatus,
      isOnline: rider.isOnline,
      locationConsentGranted: rider.locationConsentGranted,
      todayCompletedCount: todayCompleted.length,
      todayEstimatedEarnings: sumEarnings(todayCompleted),
      weeklyEstimatedEarnings: sumEarnings(weekCompleted),
      confirmedPayoutTotal: Number(confirmedPayout._sum.netPayoutAmount ?? 0),
      availableRequestsCount: availableOffers,
      avgRating: Number(rider.avgRating),
      activeDelivery: activeAssignment,
    };
  }

  // ---------------------------------------------------------------------------
  // Delivery Requests & Atomic Accept (No Duplicate Assignment!)
  // ---------------------------------------------------------------------------

  async listAvailableOffers(userId: string) {
    const rider = await this.getRiderOrThrow(userId);
    this.assertApproved(rider.approvalStatus);
    if (!rider.isOnline) {
      return [];
    }

    const now = new Date();
    return this.prisma.deliveryAssignment.findMany({
      where: {
        deliveryPartnerId: null,
        status: { in: [DeliveryStatus.SEARCHING_RIDER, DeliveryStatus.OFFERED] },
        NOT: { rejectedByPartnerIds: { has: rider.id } },
        OR: [{ offerExpiresAt: null }, { offerExpiresAt: { gt: now } }],
      },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            estimatedPrepMins: true,
            restaurant: { select: { name: true } },
            branch: { select: { addressLine: true, city: true, latitude: true, longitude: true } },
            deliveryAddressSnapshot: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
      take: 20,
    });
  }

  async acceptOffer(userId: string, assignmentId: string) {
    const rider = await this.getRiderOrThrow(userId);
    this.assertApproved(rider.approvalStatus);
    if (!rider.isOnline) {
      throw new BadRequestException('Go online before accepting a delivery request.');
    }

    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      // Atomic conditional update guarantees ONLY ONE rider can ever accept an order!
      const result = await tx.deliveryAssignment.updateMany({
        where: {
          id: assignmentId,
          deliveryPartnerId: null,
          status: { in: [DeliveryStatus.SEARCHING_RIDER, DeliveryStatus.OFFERED] },
          OR: [{ offerExpiresAt: null }, { offerExpiresAt: { gt: now } }],
        },
        data: {
          deliveryPartnerId: rider.id,
          status: DeliveryStatus.ASSIGNED,
          assignedAt: now,
        },
      });

      if (result.count === 0) {
        throw new ConflictException(
          'This delivery request has expired or was already accepted by another partner.',
        );
      }

      return tx.deliveryAssignment.findUnique({
        where: { id: assignmentId },
        include: {
          order: {
            select: {
              id: true,
              orderNumber: true,
              status: true,
              deliveryAddressSnapshot: true,
              customerNotes: true,
              restaurant: { select: { name: true } },
              branch: { select: { addressLine: true, latitude: true, longitude: true, phone: true } },
            },
          },
        },
      });
    });
  }

  async rejectOffer(userId: string, assignmentId: string) {
    const rider = await this.getRiderOrThrow(userId);
    const assignment = await this.prisma.deliveryAssignment.findUnique({
      where: { id: assignmentId },
    });
    if (!assignment || assignment.deliveryPartnerId !== null) {
      throw new NotFoundException('Open delivery request not found.');
    }

    await this.prisma.deliveryAssignment.update({
      where: { id: assignmentId },
      data: {
        rejectedByPartnerIds: { push: rider.id },
      },
    });
    return { rejected: true };
  }

  // ---------------------------------------------------------------------------
  // Pickup & Delivery Verification (OTP Required Before DELIVERED!)
  // ---------------------------------------------------------------------------

  async markArrivedAtRestaurant(userId: string, assignmentId: string) {
    const rider = await this.getRiderOrThrow(userId);
    const assignment = await this.getOwnedAssignment(rider.id, assignmentId);
    if (assignment.status !== DeliveryStatus.ASSIGNED) {
      throw new BadRequestException(
        `Cannot mark arrival from status ${assignment.status}.`,
      );
    }
    return this.prisma.deliveryAssignment.update({
      where: { id: assignment.id },
      data: { status: DeliveryStatus.ARRIVED_AT_RESTAURANT },
    });
  }

  async confirmPickup(
    userId: string,
    assignmentId: string,
    dto: ConfirmPickupDto,
  ) {
    const rider = await this.getRiderOrThrow(userId);
    const assignment = await this.getOwnedAssignment(rider.id, assignmentId);

    if (
      assignment.status !== DeliveryStatus.ARRIVED_AT_RESTAURANT &&
      assignment.status !== DeliveryStatus.ASSIGNED
    ) {
      throw new BadRequestException(
        `Cannot confirm pickup from status ${assignment.status}.`,
      );
    }

    if (assignment.pickupOtp && assignment.pickupOtp !== dto.pickupOtp) {
      throw new BadRequestException('Invalid pickup verification code.');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.deliveryAssignment.update({
        where: { id: assignment.id },
        data: {
          status: DeliveryStatus.PICKED_UP,
          pickedUpAt: new Date(),
        },
      });
      await tx.order.update({
        where: { id: assignment.orderId },
        data: { status: OrderStatus.OUT_FOR_DELIVERY },
      });
      await tx.orderEvent.create({
        data: {
          orderId: assignment.orderId,
          actorId: userId,
          fromStatus: OrderStatus.READY_FOR_PICKUP,
          toStatus: OrderStatus.OUT_FOR_DELIVERY,
          note: 'Picked up by delivery partner.',
        },
      });
      return updated;
    });
  }

  async completeDelivery(
    userId: string,
    assignmentId: string,
    dto: CompleteDeliveryDto,
  ) {
    const rider = await this.getRiderOrThrow(userId);
    const assignment = await this.prisma.deliveryAssignment.findFirst({
      where: { id: assignmentId, deliveryPartnerId: rider.id },
      include: { order: { select: { id: true, deliveryOtp: true, status: true } } },
    });
    if (!assignment) {
      throw new NotFoundException('Delivery assignment not found.');
    }

    if (
      assignment.status !== DeliveryStatus.PICKED_UP &&
      assignment.status !== DeliveryStatus.ARRIVED_AT_CUSTOMER
    ) {
      throw new BadRequestException(
        `Cannot complete delivery from status ${assignment.status}.`,
      );
    }

    // Strict verification: NEVER allow DELIVERED without matching OTP!
    if (!assignment.order.deliveryOtp || assignment.order.deliveryOtp !== dto.deliveryOtp) {
      throw new BadRequestException(
        'Invalid or missing customer delivery OTP. Delivery cannot be completed without verification.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const updated = await tx.deliveryAssignment.update({
        where: { id: assignment.id },
        data: {
          status: DeliveryStatus.DELIVERED,
          deliveredAt: now,
          otpVerifiedAt: now,
        },
      });
      await tx.order.update({
        where: { id: assignment.orderId },
        data: {
          status: OrderStatus.DELIVERED,
          deliveredAt: now,
        },
      });
      await tx.orderEvent.create({
        data: {
          orderId: assignment.orderId,
          actorId: userId,
          fromStatus: assignment.order.status,
          toStatus: OrderStatus.DELIVERED,
          note: 'Delivered with customer OTP verification.',
        },
      });
      return updated;
    });
  }

  async reportFailedDelivery(
    userId: string,
    assignmentId: string,
    dto: ReportFailedDeliveryDto,
  ) {
    const rider = await this.getRiderOrThrow(userId);
    const assignment = await this.getOwnedAssignment(rider.id, assignmentId);
    if (assignment.status === DeliveryStatus.DELIVERED) {
      throw new BadRequestException('Cannot fail an already delivered order.');
    }
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.deliveryAssignment.update({
        where: { id: assignment.id },
        data: {
          status: DeliveryStatus.CANCELLED,
          failureReason: dto.reason.trim(),
        },
      });
      await tx.orderEvent.create({
        data: {
          orderId: assignment.orderId,
          actorId: userId,
          toStatus: OrderStatus.OUT_FOR_DELIVERY,
          note: `Failed delivery reported: ${dto.reason.trim()}`,
        },
      });
      return updated;
    });
  }

  // ---------------------------------------------------------------------------
  // Consent-Based Location Tracking
  // ---------------------------------------------------------------------------

  async updateLocation(userId: string, dto: UpdateRiderLocationDto) {
    const rider = await this.getRiderOrThrow(userId);
    if (!rider.locationConsentGranted) {
      throw new ForbiddenException(
        'Location consent is required before sharing coordinates.',
      );
    }
    if (!rider.isOnline) {
      throw new BadRequestException('Location is only collected while online.');
    }

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.deliveryPartner.update({
        where: { id: rider.id },
        data: {
          currentLat: dto.latitude,
          currentLng: dto.longitude,
          lastLocationAt: now,
        },
      }),
      this.prisma.riderLocationLog.create({
        data: {
          deliveryPartnerId: rider.id,
          assignmentId: dto.assignmentId ?? null,
          latitude: dto.latitude,
          longitude: dto.longitude,
          heading: dto.heading,
          speedKmh: dto.speedKmh,
          recordedAt: now,
        },
      }),
    ]);
    return { recorded: true, recordedAt: now.toISOString() };
  }

  // ---------------------------------------------------------------------------
  // Earnings & History (Estimates Separated from Confirmed Payouts)
  // ---------------------------------------------------------------------------

  async getEarnings(userId: string, range: 'daily' | 'weekly' | 'monthly') {
    const rider = await this.getRiderOrThrow(userId);
    const since = new Date();
    if (range === 'daily') since.setDate(since.getDate() - 1);
    else if (range === 'weekly') since.setDate(since.getDate() - 7);
    else since.setDate(since.getDate() - 30);

    const [deliveries, settlements] = await Promise.all([
      this.prisma.deliveryAssignment.findMany({
        where: {
          deliveryPartnerId: rider.id,
          status: DeliveryStatus.DELIVERED,
          deliveredAt: { gte: since },
        },
        select: {
          id: true,
          riderEarning: true,
          tipAmount: true,
          incentiveAmount: true,
          deliveredAt: true,
        },
        orderBy: { deliveredAt: 'desc' },
      }),
      this.prisma.riderPayoutSettlement.findMany({
        where: { deliveryPartnerId: rider.id },
        orderBy: { periodEnd: 'desc' },
      }),
    ]);

    const baseEarnings = deliveries.reduce((s, d) => s + Number(d.riderEarning), 0);
    const tipsTotal = deliveries.reduce((s, d) => s + Number(d.tipAmount), 0);
    const incentivesTotal = deliveries.reduce((s, d) => s + Number(d.incentiveAmount), 0);
    const confirmedPayoutTotal = settlements
      .filter((s) => s.status === PayoutStatus.PAID)
      .reduce((s, p) => s + Number(p.netPayoutAmount), 0);

    return {
      range,
      isEstimateOnly: true,
      completedCount: deliveries.length,
      baseEarnings: Math.round(baseEarnings * 100) / 100,
      tipsTotal: Math.round(tipsTotal * 100) / 100,
      incentivesTotal: Math.round(incentivesTotal * 100) / 100,
      estimatedTotal:
        Math.round((baseEarnings + tipsTotal + incentivesTotal) * 100) / 100,
      confirmedPayoutTotal: Math.round(confirmedPayoutTotal * 100) / 100,
      settlements,
    };
  }

  async listHistory(userId: string) {
    const rider = await this.getRiderOrThrow(userId);
    return this.prisma.deliveryAssignment.findMany({
      where: { deliveryPartnerId: rider.id },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            restaurant: { select: { name: true } },
            deliveryAddressSnapshot: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
    });
  }

  private async getOwnedAssignment(riderId: string, assignmentId: string) {
    const assignment = await this.prisma.deliveryAssignment.findFirst({
      where: { id: assignmentId, deliveryPartnerId: riderId },
    });
    if (!assignment) {
      throw new NotFoundException('Delivery assignment not found.');
    }
    return assignment;
  }
}
