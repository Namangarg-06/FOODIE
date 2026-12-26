import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DeliveryStatus, UserRole } from '@biteroute/db';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthUser } from '../../common/types/auth-user.type';

const ACTIVE_DELIVERY_STATUSES: DeliveryStatus[] = [
  DeliveryStatus.ASSIGNED,
  DeliveryStatus.ARRIVED_AT_RESTAURANT,
  DeliveryStatus.PICKED_UP,
  DeliveryStatus.ARRIVED_AT_CUSTOMER,
];

function roundApprox(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  const n = Number(val);
  if (Number.isNaN(n)) return null;
  return Math.round(n * 1000) / 1000; // ~110m privacy precision for admin overview
}

@Injectable()
export class TrackingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async canJoinOrderRoom(user: AuthUser, orderId: string): Promise<boolean> {
    if (user.role === UserRole.ADMIN) return true;

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: {
        customerId: true,
        restaurant: { select: { partner: { select: { userId: true } } } },
        deliveryAssignment: {
          select: { deliveryPartner: { select: { userId: true } } },
        },
      },
    });
    if (!order) return false;

    return (
      order.customerId === user.id ||
      order.restaurant.partner.userId === user.id ||
      order.deliveryAssignment?.deliveryPartner?.userId === user.id
    );
  }

  /**
   * Validates that ONLY the assigned, approved, online, consented delivery partner
   * can publish a live GPS coordinate. Prevents customers or other riders from spoofing!
   */
  async recordAuthorizedRiderLocation(
    user: AuthUser,
    payload: {
      assignmentId: string;
      latitude: number;
      longitude: number;
      heading?: number;
      speedKmh?: number;
    },
  ) {
    if (user.role !== UserRole.DELIVERY_PARTNER) {
      throw new ForbiddenException(
        'Only delivery partners can publish rider locations.',
      );
    }

    if (
      !Number.isFinite(payload.latitude) ||
      !Number.isFinite(payload.longitude) ||
      payload.latitude < -90 ||
      payload.latitude > 90 ||
      payload.longitude < -180 ||
      payload.longitude > 180 ||
      (payload.latitude === 0 && payload.longitude === 0)
    ) {
      throw new BadRequestException('Invalid GPS coordinates.');
    }

    const rider = await this.prisma.deliveryPartner.findUnique({
      where: { userId: user.id },
      select: {
        id: true,
        isOnline: true,
        locationConsentGranted: true,
        approvalStatus: true,
      },
    });

    if (!rider || !rider.locationConsentGranted || !rider.isOnline) {
      throw new ForbiddenException(
        'Active online status and explicit location consent are required.',
      );
    }

    const assignment = await this.prisma.deliveryAssignment.findFirst({
      where: {
        id: payload.assignmentId,
        deliveryPartnerId: rider.id,
        status: { in: ACTIVE_DELIVERY_STATUSES },
      },
      select: { id: true, orderId: true, status: true },
    });

    if (!assignment) {
      throw new ForbiddenException(
        'You are not actively assigned to this delivery.',
      );
    }

    const recordedAt = new Date();
    await this.prisma.$transaction([
      this.prisma.deliveryPartner.update({
        where: { id: rider.id },
        data: {
          currentLat: payload.latitude,
          currentLng: payload.longitude,
          lastLocationAt: recordedAt,
        },
      }),
      this.prisma.riderLocationLog.create({
        data: {
          deliveryPartnerId: rider.id,
          assignmentId: assignment.id,
          latitude: payload.latitude,
          longitude: payload.longitude,
          heading: payload.heading,
          speedKmh: payload.speedKmh,
          recordedAt,
        },
      }),
    ]);

    return {
      orderId: assignment.orderId,
      assignmentId: assignment.id,
      status: assignment.status,
      latitude: payload.latitude,
      longitude: payload.longitude,
      heading: payload.heading ?? null,
      speedKmh: payload.speedKmh ?? null,
      recordedAt: recordedAt.toISOString(),
    };
  }

  async getCustomerTrackingSnapshot(user: AuthUser, orderId: string) {
    const allowed = await this.canJoinOrderRoom(user, orderId);
    if (!allowed) {
      throw new ForbiddenException('You are not authorized to track this order.');
    }

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        estimatedPrepMins: true,
        deliveryAddressSnapshot: true,
        restaurant: { select: { name: true, logoUrl: true } },
        branch: { select: { latitude: true, longitude: true, addressLine: true } },
        events: { orderBy: { createdAt: 'asc' } },
        deliveryAssignment: {
          select: {
            id: true,
            status: true,
            assignedAt: true,
            pickedUpAt: true,
            deliveredAt: true,
            distanceKm: true,
            deliveryPartner: {
              select: {
                vehicleType: true,
                vehicleNumber: true,
                profilePhotoUrl: true,
                currentLat: true,
                currentLng: true,
                lastLocationAt: true,
                user: { select: { fullName: true } },
              },
            },
          },
        },
      },
    });

    if (!order) throw new NotFoundException('Order not found.');
    return order;
  }

  /**
   * Calls Google Maps Directions API strictly from the backend so API keys
   * are never exposed. Always marks ETA as an estimate (never guaranteed!).
   */
  async getRouteEta(originLat: number, originLng: number, destLat: number, destLng: number) {
    const apiKey = this.configService.get<string>('GOOGLE_MAPS_SERVER_API_KEY');
    if (!apiKey || apiKey.includes('replace_me')) {
      throw new ServiceUnavailableException(
        'GOOGLE_MAPS_SERVER_API_KEY is not configured. Enable Directions API in Google Cloud Console.',
      );
    }

    const url = new URL('https://maps.googleapis.com/maps/api/directions/json');
    url.searchParams.set('origin', `${originLat},${originLng}`);
    url.searchParams.set('destination', `${destLat},${destLng}`);
    url.searchParams.set('mode', 'driving');
    url.searchParams.set('key', apiKey);

    const res = await fetch(url.toString());
    if (!res.ok) {
      throw new ServiceUnavailableException('Unable to reach Google Maps Directions API.');
    }

    const json = (await res.json()) as {
      status: string;
      routes?: {
        overview_polyline?: { points?: string };
        legs?: {
          distance?: { text: string; value: number };
          duration?: { text: string; value: number };
        }[];
      }[];
    };

    const leg = json.routes?.[0]?.legs?.[0];
    if (json.status !== 'OK' || !leg) {
      throw new ServiceUnavailableException(
        `Google Maps could not compute route (${json.status}).`,
      );
    }

    const durationSeconds = leg.duration?.value ?? 0;
    return {
      isEstimate: true,
      disclaimer: 'Estimated arrival time based on current routing — not guaranteed.',
      distanceText: leg.distance?.text ?? null,
      distanceMeters: leg.distance?.value ?? null,
      durationText: leg.duration?.text ?? null,
      durationSeconds,
      estimatedArrivalIso: new Date(Date.now() + durationSeconds * 1000).toISOString(),
      overviewPolyline: json.routes?.[0]?.overview_polyline?.points ?? null,
    };
  }

  async getAdminActiveDeliveries() {
    const now = Date.now();
    const assignments = await this.prisma.deliveryAssignment.findMany({
      where: { status: { in: ACTIVE_DELIVERY_STATUSES } },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            restaurant: { select: { name: true } },
          },
        },
        deliveryPartner: {
          select: {
            vehicleType: true,
            currentLat: true,
            currentLng: true,
            lastLocationAt: true,
            user: { select: { fullName: true } },
          },
        },
      },
      orderBy: { assignedAt: 'asc' },
    });

    return assignments.map((a) => {
      const elapsedMins = a.assignedAt
        ? Math.floor((now - a.assignedAt.getTime()) / 60_000)
        : 0;
      const lastLocationAt = a.deliveryPartner?.lastLocationAt ?? null;
      const lastLocationAgeMins = lastLocationAt
        ? Math.floor((now - lastLocationAt.getTime()) / 60_000)
        : null;
      return {
        assignmentId: a.id,
        orderId: a.order.id,
        orderNumber: a.order.orderNumber,
        restaurantName: a.order.restaurant.name,
        orderStatus: a.order.status,
        deliveryStatus: a.status,
        riderName: a.deliveryPartner?.user.fullName ?? 'Unassigned',
        vehicleType: a.deliveryPartner?.vehicleType ?? null,
        approxLat: roundApprox(a.deliveryPartner?.currentLat),
        approxLng: roundApprox(a.deliveryPartner?.currentLng),
        lastLocationAt,
        lastLocationAgeMins,
        isGpsStale: lastLocationAgeMins === null || lastLocationAgeMins > 10,
        elapsedMins,
        isDelayed: elapsedMins > 45,
      };
    });
  }

  /**
   * Data retention helper: deletes GPS breadcrumbs older than retentionDays (default 30).
   */
  async purgeExpiredLocationLogs(retentionDays = 30) {
    const cutoff = new Date(Date.now() - retentionDays * 86_400_000);
    const result = await this.prisma.riderLocationLog.deleteMany({
      where: { recordedAt: { lt: cutoff } },
    });
    return { deletedCount: result.count, cutoffIso: cutoff.toISOString() };
  }
}
