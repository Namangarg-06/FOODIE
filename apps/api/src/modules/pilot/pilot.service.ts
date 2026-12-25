import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AlertSeverity,
  AlertStatus,
  ApprovalStatus,
  DeliveryStatus,
  LeadStage,
  OperationalAlertType,
  OrderStatus,
  Prisma,
  SubscriptionStatus,
  UserRole,
} from '@biteroute/db';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CalculateUnitEconomicsDto,
  CreateDeliveryZoneDto,
  CreatePilotFeedbackDto,
  CreateRestaurantLeadDto,
  OperatingMode,
  UpdateAlertStatusDto,
  UpdateDeliveryZoneDto,
  UpdateOperatingModeDto,
  UpdatePilotBudgetDto,
  UpdatePilotTargetsDto,
  UpdateRestaurantLeadDto,
  UpsertRiderOnboardingDto,
} from './dto/pilot.dto';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export const REQUIRED_LAUNCH_CHECKLIST_KEYS = [
  'productionBackend',
  'paymentGatewayConfigured',
  'restaurantApprovals',
  'deliveryPartnersReady',
  'customerAppVerified',
  'orderWorkflowTested',
  'refundWorkflowTested',
  'customerSupportReady',
  'fssaiComplianceVerified',
  'legalDocsReviewed',
  'escalationContactsSet',
] as const;

const MODE_SETTING_KEY = 'pilot_operating_mode';
const TARGETS_SETTING_KEY = 'pilot_targets';
const BUDGET_SETTING_KEY = 'pilot_budget_assumptions';

const DEFAULT_TRAINING_CHECKLIST = {
  customerCommunication: false,
  foodHandling: false,
  pickupProcedure: false,
  deliveryOtp: false,
  codCashHandling: false,
  roadSafety: false,
  customerPrivacy: false,
};

@Injectable()
export class PilotService {
  constructor(private readonly prisma: PrismaService) {}

  private async logAudit(
    adminId: string,
    action: string,
    entityType: string,
    entityId: string,
    metadata?: Record<string, unknown>,
  ) {
    await this.prisma.adminAuditLog.create({
      data: {
        adminId,
        action,
        entityType,
        entityId,
        metadata: metadata as Prisma.InputJsonValue | undefined,
      },
    });
  }

  // ---------------------------------------------------------------------------
  // 1. Configurable Indore Delivery Zones
  // ---------------------------------------------------------------------------

  listZones() {
    return this.prisma.deliveryZone.findMany({
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });
  }

  async createZone(adminId: string, dto: CreateDeliveryZoneDto) {
    const code = dto.code.trim().toUpperCase();
    const existing = await this.prisma.deliveryZone.findUnique({ where: { code } });
    if (existing) {
      throw new ConflictException(`Delivery zone with code "${code}" already exists.`);
    }

    const zone = await this.prisma.deliveryZone.create({
      data: {
        name: dto.name.trim(),
        code,
        city: dto.city?.trim() || 'Indore',
        state: dto.state?.trim() || 'Madhya Pradesh',
        centerLat: dto.centerLat,
        centerLng: dto.centerLng,
        boundaryGeoJson: dto.boundaryGeoJson as Prisma.InputJsonValue | undefined,
        deliveryRadiusKm: dto.deliveryRadiusKm,
        baseDeliveryFee: dto.baseDeliveryFee,
        perKmFee: dto.perKmFee,
        minOrderAmount: dto.minOrderAmount,
        estimatedDeliveryMins: dto.estimatedDeliveryMins,
        peakMultiplier: dto.peakMultiplier ?? 1,
        subscriptionFeeFlat: dto.subscriptionFeeFlat ?? 0,
        isServiceAvailable: dto.isServiceAvailable ?? true,
        isActive: dto.isActive ?? false,
      },
    });

    await this.logAudit(adminId, 'PILOT_ZONE_CREATED', 'DeliveryZone', zone.id, {
      code: zone.code,
      name: zone.name,
    });
    return zone;
  }

  async updateZone(adminId: string, zoneId: string, dto: UpdateDeliveryZoneDto) {
    const zone = await this.prisma.deliveryZone.findUnique({ where: { id: zoneId } });
    if (!zone) throw new NotFoundException('Delivery zone not found.');

    const updated = await this.prisma.deliveryZone.update({
      where: { id: zoneId },
      data: dto,
    });
    await this.logAudit(adminId, 'PILOT_ZONE_UPDATED', 'DeliveryZone', zoneId, { ...dto });
    return updated;
  }

  async toggleZone(adminId: string, zoneId: string, isActive: boolean) {
    const zone = await this.prisma.deliveryZone.findUnique({ where: { id: zoneId } });
    if (!zone) throw new NotFoundException('Delivery zone not found.');

    const updated = await this.prisma.deliveryZone.update({
      where: { id: zoneId },
      data: { isActive },
    });
    await this.logAudit(adminId, 'PILOT_ZONE_TOGGLED', 'DeliveryZone', zoneId, {
      isActive,
    });
    return updated;
  }

  // ---------------------------------------------------------------------------
  // 2. Operating Mode & Launch Readiness Gate
  // ---------------------------------------------------------------------------

  async getOperatingMode() {
    const row = await this.prisma.platformSetting.findUnique({
      where: { key: MODE_SETTING_KEY },
    });
    const raw = (row?.value ?? {}) as {
      mode?: OperatingMode;
      checklist?: Record<string, boolean>;
      approvedBy?: string | null;
      approvedAt?: string | null;
      note?: string | null;
    };

    const checklist: Record<string, boolean> = {};
    for (const key of REQUIRED_LAUNCH_CHECKLIST_KEYS) {
      checklist[key] = Boolean(raw.checklist?.[key]);
    }

    return {
      mode: raw.mode ?? OperatingMode.INTERNAL_TESTING,
      checklist,
      requiredChecklistKeys: REQUIRED_LAUNCH_CHECKLIST_KEYS,
      allChecklistVerified: REQUIRED_LAUNCH_CHECKLIST_KEYS.every((k) => checklist[k]),
      approvedBy: raw.approvedBy ?? null,
      approvedAt: raw.approvedAt ?? null,
      note: raw.note ?? null,
    };
  }

  async updateOperatingMode(adminId: string, dto: UpdateOperatingModeDto) {
    const current = await this.getOperatingMode();
    const mergedChecklist: Record<string, boolean> = { ...current.checklist };
    if (dto.checklist) {
      for (const key of REQUIRED_LAUNCH_CHECKLIST_KEYS) {
        if (typeof dto.checklist[key] === 'boolean') {
          mergedChecklist[key] = dto.checklist[key];
        }
      }
    }

    const isPromotingToPublic =
      dto.mode === OperatingMode.LIMITED_PILOT ||
      dto.mode === OperatingMode.PUBLIC_LAUNCH;

    if (isPromotingToPublic) {
      if (!dto.confirmApproval) {
        throw new BadRequestException(
          'Explicit authorized admin approval (confirmApproval: true) is required to switch to a pilot or public mode.',
        );
      }
      const missing = REQUIRED_LAUNCH_CHECKLIST_KEYS.filter(
        (key) => !mergedChecklist[key],
      );
      if (missing.length > 0) {
        throw new BadRequestException(
          `Cannot switch to ${dto.mode}. Complete launch readiness items first: ${missing.join(', ')}`,
        );
      }
    }

    const nextValue = {
      mode: dto.mode,
      checklist: mergedChecklist,
      approvedBy: adminId,
      approvedAt: new Date().toISOString(),
      note: dto.note ?? null,
    };

    await this.prisma.platformSetting.upsert({
      where: { key: MODE_SETTING_KEY },
      create: {
        key: MODE_SETTING_KEY,
        value: nextValue as Prisma.InputJsonValue,
        description: 'BiteRoute operating mode & launch readiness checklist gate',
        updatedBy: adminId,
      },
      update: {
        value: nextValue as Prisma.InputJsonValue,
        updatedBy: adminId,
      },
    });

    await this.logAudit(
      adminId,
      'OPERATING_MODE_CHANGED',
      'PlatformSetting',
      MODE_SETTING_KEY,
      { from: current.mode, to: dto.mode, note: dto.note ?? null },
    );

    return this.getOperatingMode();
  }

  // ---------------------------------------------------------------------------
  // 3. Restaurant Acquisition Pipeline (9-stage CRM, strict activation gate)
  // ---------------------------------------------------------------------------

  listLeads(stage?: LeadStage) {
    return this.prisma.restaurantLead.findMany({
      where: stage ? { stage } : undefined,
      include: { zone: { select: { id: true, name: true, code: true } } },
      orderBy: [{ followUpAt: 'asc' }, { updatedAt: 'desc' }],
    });
  }

  async createLead(adminId: string, dto: CreateRestaurantLeadDto) {
    const lead = await this.prisma.restaurantLead.create({
      data: {
        businessName: dto.businessName.trim(),
        category: dto.category.trim().toUpperCase(),
        ownerName: dto.ownerName.trim(),
        contactPhone: dto.contactPhone.trim(),
        contactEmail: dto.contactEmail?.trim() || null,
        address: dto.address?.trim() || null,
        zoneId: dto.zoneId ?? null,
        proposedCommissionPercent: dto.proposedCommissionPercent ?? null,
        followUpAt: dto.followUpAt ? new Date(dto.followUpAt) : null,
        notes: dto.notes ?? null,
        assignedAdminId: adminId,
      },
    });
    await this.logAudit(adminId, 'LEAD_CREATED', 'RestaurantLead', lead.id, {
      businessName: lead.businessName,
    });
    return lead;
  }

  async updateLead(adminId: string, leadId: string, dto: UpdateRestaurantLeadDto) {
    const existing = await this.prisma.restaurantLead.findUnique({
      where: { id: leadId },
    });
    if (!existing) throw new NotFoundException('Restaurant lead not found.');

    const fssaiVerified = dto.fssaiVerified ?? existing.fssaiVerified;
    const bankVerified = dto.bankVerified ?? existing.bankVerified;
    const agreementSigned = dto.agreementSigned ?? existing.agreementSigned;

    if (dto.stage === LeadStage.ACTIVATED) {
      if (!fssaiVerified || !bankVerified || !agreementSigned) {
        throw new BadRequestException(
          'Cannot mark lead ACTIVATED until FSSAI verification, bank verification, and agreement signing are all complete.',
        );
      }
    }

    const updated = await this.prisma.restaurantLead.update({
      where: { id: leadId },
      data: {
        stage: dto.stage,
        zoneId: dto.zoneId,
        proposedCommissionPercent: dto.proposedCommissionPercent,
        fssaiVerified,
        menuCollected: dto.menuCollected ?? existing.menuCollected,
        bankVerified,
        agreementSigned,
        followUpAt: dto.followUpAt ? new Date(dto.followUpAt) : existing.followUpAt,
        notes: dto.notes ?? existing.notes,
      },
    });

    await this.logAudit(adminId, 'LEAD_UPDATED', 'RestaurantLead', leadId, {
      fromStage: existing.stage,
      toStage: updated.stage,
    });
    return updated;
  }

  // ---------------------------------------------------------------------------
  // 4. Delivery Partner Onboarding & Training Checklist
  // ---------------------------------------------------------------------------

  async listRiderOnboardings() {
    const riders = await this.prisma.deliveryPartner.findMany({
      include: {
        user: { select: { id: true, fullName: true, phone: true, email: true } },
        documents: { select: { id: true, docType: true, status: true } },
        onboardingRecord: {
          include: { zone: { select: { id: true, name: true, code: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return riders.map((r) => ({
      deliveryPartnerId: r.id,
      fullName: r.user.fullName,
      phone: r.user.phone,
      vehicleType: r.vehicleType,
      approvalStatus: r.approvalStatus,
      documents: r.documents,
      onboarding: r.onboardingRecord ?? {
        zoneId: null,
        zone: null,
        emergencyContactName: null,
        emergencyContactPhone: null,
        agreementSigned: false,
        trainingCompleted: false,
        trainingChecklist: DEFAULT_TRAINING_CHECKLIST,
        trainedAt: null,
        notes: null,
      },
    }));
  }

  async upsertRiderOnboarding(
    adminId: string,
    deliveryPartnerId: string,
    dto: UpsertRiderOnboardingDto,
  ) {
    const rider = await this.prisma.deliveryPartner.findUnique({
      where: { id: deliveryPartnerId },
    });
    if (!rider) throw new NotFoundException('Delivery partner not found.');

    const existing = await this.prisma.riderOnboardingRecord.findUnique({
      where: { deliveryPartnerId },
    });

    const checklist = {
      ...DEFAULT_TRAINING_CHECKLIST,
      ...((existing?.trainingChecklist as Record<string, boolean> | null) ?? {}),
      ...(dto.trainingChecklist ?? {}),
    };

    const trainingCompleted = dto.trainingCompleted ?? existing?.trainingCompleted ?? false;
    const record = await this.prisma.riderOnboardingRecord.upsert({
      where: { deliveryPartnerId },
      create: {
        deliveryPartnerId,
        zoneId: dto.zoneId ?? null,
        emergencyContactName: dto.emergencyContactName ?? null,
        emergencyContactPhone: dto.emergencyContactPhone ?? null,
        agreementSigned: dto.agreementSigned ?? false,
        trainingCompleted,
        trainingChecklist: checklist as Prisma.InputJsonValue,
        trainedAt: trainingCompleted ? new Date() : null,
        notes: dto.notes ?? null,
      },
      update: {
        zoneId: dto.zoneId !== undefined ? dto.zoneId : existing?.zoneId,
        emergencyContactName:
          dto.emergencyContactName !== undefined
            ? dto.emergencyContactName
            : existing?.emergencyContactName,
        emergencyContactPhone:
          dto.emergencyContactPhone !== undefined
            ? dto.emergencyContactPhone
            : existing?.emergencyContactPhone,
        agreementSigned:
          dto.agreementSigned !== undefined
            ? dto.agreementSigned
            : existing?.agreementSigned,
        trainingCompleted,
        trainingChecklist: checklist as Prisma.InputJsonValue,
        trainedAt: trainingCompleted ? existing?.trainedAt ?? new Date() : null,
        notes: dto.notes !== undefined ? dto.notes : existing?.notes,
      },
    });

    await this.logAudit(
      adminId,
      'RIDER_ONBOARDING_UPDATED',
      'RiderOnboardingRecord',
      record.id,
      { deliveryPartnerId, trainingCompleted },
    );
    return record;
  }

  // ---------------------------------------------------------------------------
  // 5. Daily Pilot Operations Dashboard (Real PostgreSQL Data Only!)
  // ---------------------------------------------------------------------------

  async getPilotDashboard() {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      todayOrders,
      completedToday,
      pendingToday,
      cancelledToday,
      activeRestaurants,
      activeRiders,
      totalCustomers,
      activeSubscribers,
      openTickets,
      pendingRefunds,
      deliveredWithTime,
      deliveredAll,
      skippedMealsToday,
      openAlerts,
      zones,
      leadsCountByStage,
    ] = await Promise.all([
      this.prisma.order.count({ where: { createdAt: { gte: startOfToday } } }),
      this.prisma.order.count({
        where: { createdAt: { gte: startOfToday }, status: OrderStatus.DELIVERED },
      }),
      this.prisma.order.count({
        where: {
          status: {
            in: [
              OrderStatus.PLACED,
              OrderStatus.ACCEPTED,
              OrderStatus.PREPARING,
              OrderStatus.READY_FOR_PICKUP,
              OrderStatus.PICKED_UP,
              OrderStatus.OUT_FOR_DELIVERY,
            ],
          },
        },
      }),
      this.prisma.order.count({
        where: {
          createdAt: { gte: startOfToday },
          status: {
            in: [OrderStatus.CANCELLED, OrderStatus.REJECTED, OrderStatus.FAILED_DELIVERY],
          },
        },
      }),
      this.prisma.restaurant.count({
        where: { approvalStatus: ApprovalStatus.APPROVED, isActive: true, deletedAt: null },
      }),
      this.prisma.deliveryPartner.count({
        where: { approvalStatus: ApprovalStatus.APPROVED, isOnline: true },
      }),
      this.prisma.user.count({ where: { role: UserRole.CUSTOMER, deletedAt: null } }),
      this.prisma.customerSubscription.count({
        where: { status: SubscriptionStatus.ACTIVE },
      }),
      this.prisma.supportTicket.count({
        where: { status: { in: ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'ESCALATED'] } },
      }),
      this.prisma.refund.count({ where: { status: 'INITIATED' } }),
      this.prisma.order.findMany({
        where: {
          status: OrderStatus.DELIVERED,
          placedAt: { not: null },
          deliveredAt: { not: null },
        },
        select: { placedAt: true, deliveredAt: true, totalAmount: true },
        take: 200,
        orderBy: { deliveredAt: 'desc' },
      }),
      this.prisma.order.aggregate({
        where: { status: OrderStatus.DELIVERED },
        _avg: { totalAmount: true },
        _count: { id: true },
      }),
      this.prisma.subscriptionMealRecord.count({
        where: { mealDate: { gte: startOfToday }, status: 'SKIPPED' },
      }),
      this.prisma.operationalAlert.count({
        where: { status: { in: [AlertStatus.OPEN, AlertStatus.ESCALATED] } },
      }),
      this.prisma.deliveryZone.findMany({ orderBy: { name: 'asc' } }),
      this.prisma.restaurantLead.groupBy({
        by: ['stage'],
        _count: { id: true },
      }),
    ]);

    const deliveryMinutes = deliveredWithTime
      .map((o) =>
        o.placedAt && o.deliveredAt
          ? (o.deliveredAt.getTime() - o.placedAt.getTime()) / 60000
          : null,
      )
      .filter((v): v is number => v !== null && v > 0 && v < 300);

    const avgDeliveryMins =
      deliveryMinutes.length > 0
        ? round2(deliveryMinutes.reduce((a, b) => a + b, 0) / deliveryMinutes.length)
        : null;

    const avgOrderValue = deliveredAll._avg.totalAmount
      ? round2(Number(deliveredAll._avg.totalAmount))
      : 0;

    return {
      generatedAt: new Date().toISOString(),
      dataSource: 'LIVE_DATABASE',
      today: {
        orders: todayOrders,
        completed: completedToday,
        pendingActive: pendingToday,
        cancelledOrFailed: cancelledToday,
      },
      network: {
        activeRestaurants,
        onlineApprovedRiders: activeRiders,
        registeredCustomers: totalCustomers,
        activeSubscribers,
        skippedMealsToday,
      },
      quality: {
        avgDeliveryMins,
        avgOrderValue,
        totalDeliveredOrders: deliveredAll._count.id,
        openComplaints: openTickets,
        pendingRefunds,
        openOperationalAlerts: openAlerts,
      },
      zonesSummary: zones.map((z) => ({
        id: z.id,
        name: z.name,
        code: z.code,
        isActive: z.isActive,
        deliveryRadiusKm: Number(z.deliveryRadiusKm),
        minOrderAmount: Number(z.minOrderAmount),
        baseDeliveryFee: Number(z.baseDeliveryFee),
      })),
      leadsByStage: leadsCountByStage.map((g) => ({
        stage: g.stage,
        count: g._count.id,
      })),
    };
  }

  // ---------------------------------------------------------------------------
  // 6. Operational Alerts & Exception Scan (Deduplicated)
  // ---------------------------------------------------------------------------

  listAlerts(status?: AlertStatus) {
    return this.prisma.operationalAlert.findMany({
      where: status ? { status } : undefined,
      orderBy: [{ status: 'asc' }, { severity: 'desc' }, { createdAt: 'desc' }],
      take: 100,
    });
  }

  private async ensureAlert(
    orderId: string,
    alertType: OperationalAlertType,
    severity: AlertSeverity,
    message: string,
  ): Promise<boolean> {
    const existing = await this.prisma.operationalAlert.findFirst({
      where: {
        orderId,
        alertType,
        status: { in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.ESCALATED] },
      },
    });
    if (existing) return false;

    await this.prisma.operationalAlert.create({
      data: { orderId, alertType, severity, message },
    });
    return true;
  }

  async scanOperationalAlerts(adminId: string) {
    const now = Date.now();
    const fiveMinAgo = new Date(now - 5 * 60_000);
    const thirtyMinAgo = new Date(now - 30 * 60_000);
    const fortyFiveMinAgo = new Date(now - 45 * 60_000);

    const [unaccepted, delayedPrep, unassigned, delayedPickup, delayedDelivery, failed] =
      await Promise.all([
        this.prisma.order.findMany({
          where: { status: OrderStatus.PLACED, updatedAt: { lt: fiveMinAgo } },
          select: { id: true, orderNumber: true },
        }),
        this.prisma.order.findMany({
          where: { status: OrderStatus.PREPARING, updatedAt: { lt: thirtyMinAgo } },
          select: { id: true, orderNumber: true },
        }),
        this.prisma.deliveryAssignment.findMany({
          where: { status: DeliveryStatus.SEARCHING_RIDER, createdAt: { lt: fiveMinAgo } },
          select: { orderId: true, order: { select: { orderNumber: true } } },
        }),
        this.prisma.deliveryAssignment.findMany({
          where: {
            status: DeliveryStatus.ASSIGNED,
            assignedAt: { lt: new Date(now - 20 * 60_000) },
          },
          select: { orderId: true, order: { select: { orderNumber: true } } },
        }),
        this.prisma.order.findMany({
          where: {
            status: { in: [OrderStatus.PICKED_UP, OrderStatus.OUT_FOR_DELIVERY] },
            placedAt: { lt: fortyFiveMinAgo },
          },
          select: { id: true, orderNumber: true },
        }),
        this.prisma.order.findMany({
          where: {
            status: OrderStatus.FAILED_DELIVERY,
            updatedAt: { gte: new Date(now - 24 * 60 * 60_000) },
          },
          select: { id: true, orderNumber: true },
        }),
      ]);

    let created = 0;
    for (const o of unaccepted) {
      if (
        await this.ensureAlert(
          o.id,
          OperationalAlertType.RESTAURANT_NO_ACCEPT,
          AlertSeverity.HIGH,
          `Order ${o.orderNumber} waiting >5 min for restaurant acceptance.`,
        )
      ) {
        created++;
      }
    }
    for (const o of delayedPrep) {
      if (
        await this.ensureAlert(
          o.id,
          OperationalAlertType.PREP_DELAYED,
          AlertSeverity.MEDIUM,
          `Order ${o.orderNumber} in preparation >30 min.`,
        )
      ) {
        created++;
      }
    }
    for (const a of unassigned) {
      if (
        await this.ensureAlert(
          a.orderId,
          OperationalAlertType.RIDER_UNASSIGNED,
          AlertSeverity.CRITICAL,
          `Order ${a.order.orderNumber} has no rider assigned after 5 min.`,
        )
      ) {
        created++;
      }
    }
    for (const a of delayedPickup) {
      if (
        await this.ensureAlert(
          a.orderId,
          OperationalAlertType.PICKUP_DELAYED,
          AlertSeverity.HIGH,
          `Order ${a.order.orderNumber} rider assigned >20 min without pickup.`,
        )
      ) {
        created++;
      }
    }
    for (const o of delayedDelivery) {
      if (
        await this.ensureAlert(
          o.id,
          OperationalAlertType.DELIVERY_DELAYED,
          AlertSeverity.HIGH,
          `Order ${o.orderNumber} elapsed >45 min since placement.`,
        )
      ) {
        created++;
      }
    }
    for (const o of failed) {
      if (
        await this.ensureAlert(
          o.id,
          OperationalAlertType.FAILED_DELIVERY,
          AlertSeverity.CRITICAL,
          `Order ${o.orderNumber} marked FAILED_DELIVERY — review refund/contact.`,
        )
      ) {
        created++;
      }
    }

    await this.logAudit(adminId, 'PILOT_ALERTS_SCANNED', 'OperationalAlert', 'scan', {
      created,
    });
    return { alertsCreated: created, scannedAt: new Date().toISOString() };
  }

  async updateAlert(adminId: string, alertId: string, dto: UpdateAlertStatusDto) {
    const existing = await this.prisma.operationalAlert.findUnique({
      where: { id: alertId },
    });
    if (!existing) throw new NotFoundException('Operational alert not found.');

    const updated = await this.prisma.operationalAlert.update({
      where: { id: alertId },
      data: {
        status: dto.status,
        severity: dto.severity ?? existing.severity,
        note: dto.note ?? existing.note,
        resolvedBy: dto.status === AlertStatus.RESOLVED ? adminId : existing.resolvedBy,
        resolvedAt: dto.status === AlertStatus.RESOLVED ? new Date() : existing.resolvedAt,
      },
    });
    await this.logAudit(adminId, 'PILOT_ALERT_UPDATED', 'OperationalAlert', alertId, {
      status: dto.status,
    });
    return updated;
  }

  // ---------------------------------------------------------------------------
  // 7. Order-Level Unit Economics Calculator (GOV != Platform Revenue!)
  // ---------------------------------------------------------------------------

  calculateUnitEconomics(dto: CalculateUnitEconomicsDto) {
    const totalDiscount = round2(dto.platformDiscountShare + dto.partnerDiscountShare);
    const refundAmount = round2(dto.refundAmount ?? 0);

    const customerPayment = round2(
      Math.max(
        0,
        dto.subtotal -
          totalDiscount +
          dto.deliveryChargeToCustomer +
          dto.platformFee +
          dto.taxAmount,
      ),
    );
    const platformCommission = round2((dto.subtotal * dto.commissionPercent) / 100);
    const restaurantPayable = round2(
      Math.max(0, dto.subtotal - dto.partnerDiscountShare - platformCommission),
    );
    const paymentGatewayCharges = round2(
      (customerPayment * dto.gatewayFeePercent) / 100,
    );
    const platformGrossInflow = round2(
      platformCommission + dto.deliveryChargeToCustomer + dto.platformFee,
    );
    const estimatedPlatformContribution = round2(
      platformGrossInflow -
        dto.riderPayout -
        paymentGatewayCharges -
        dto.platformDiscountShare -
        refundAmount,
    );

    return {
      customerPayment,
      grossOrderValueIsNotRevenue: true,
      restaurantPayable,
      platformCommission,
      deliveryChargeCollected: round2(dto.deliveryChargeToCustomer),
      platformFeeCollected: round2(dto.platformFee),
      deliveryPartnerPayout: round2(dto.riderPayout),
      paymentGatewayCharges,
      platformDiscountShare: round2(dto.platformDiscountShare),
      partnerDiscountShare: round2(dto.partnerDiscountShare),
      refundAmount,
      estimatedPlatformContribution,
      note: 'Calculated from configurable inputs only. Verify GST Section 9(5), TCS & TDS separately with your CA.',
    };
  }

  // ---------------------------------------------------------------------------
  // 8. Configurable Pilot Targets vs Live Actuals
  // ---------------------------------------------------------------------------

  async getKpisAndTargets() {
    const [setting, dashboard, totalOrders, cancelledOrders, customerOrderGroups] =
      await Promise.all([
        this.prisma.platformSetting.findUnique({ where: { key: TARGETS_SETTING_KEY } }),
        this.getPilotDashboard(),
        this.prisma.order.count(),
        this.prisma.order.count({
          where: {
            status: {
              in: [OrderStatus.CANCELLED, OrderStatus.REJECTED, OrderStatus.FAILED_DELIVERY],
            },
          },
        }),
        this.prisma.order.groupBy({
          by: ['customerId'],
          where: { status: OrderStatus.DELIVERED },
          _count: { id: true },
        }),
      ]);

    const firstTimeCustomers = customerOrderGroups.length;
    const repeatCustomers = customerOrderGroups.filter((g) => g._count.id >= 2).length;
    const repeatRatePercent =
      firstTimeCustomers > 0
        ? round2((repeatCustomers / firstTimeCustomers) * 100)
        : 0;
    const cancellationRatePercent =
      totalOrders > 0 ? round2((cancelledOrders / totalOrders) * 100) : 0;

    return {
      targets: setting?.value ?? null,
      actuals: {
        activeRestaurants: dashboard.network.activeRestaurants,
        onlineApprovedRiders: dashboard.network.onlineApprovedRiders,
        registeredCustomers: dashboard.network.registeredCustomers,
        customersWithDeliveredOrder: firstTimeCustomers,
        repeatCustomers,
        repeatRatePercent,
        totalOrders,
        cancellationRatePercent,
        avgDeliveryMins: dashboard.quality.avgDeliveryMins,
        avgOrderValue: dashboard.quality.avgOrderValue,
        activeSubscribers: dashboard.network.activeSubscribers,
      },
      disclaimer:
        'Targets are configurable goals and are never presented as actual achievements.',
    };
  }

  async updateTargets(adminId: string, dto: UpdatePilotTargetsDto) {
    await this.prisma.platformSetting.upsert({
      where: { key: TARGETS_SETTING_KEY },
      create: {
        key: TARGETS_SETTING_KEY,
        value: dto as unknown as Prisma.InputJsonValue,
        description: 'Configurable Indore pilot KPI targets',
        updatedBy: adminId,
      },
      update: {
        value: dto as unknown as Prisma.InputJsonValue,
        updatedBy: adminId,
      },
    });
    await this.logAudit(
      adminId,
      'PILOT_TARGETS_UPDATED',
      'PlatformSetting',
      TARGETS_SETTING_KEY,
      { ...dto },
    );
    return this.getKpisAndTargets();
  }

  // ---------------------------------------------------------------------------
  // 9. Pilot Financial Model / Monthly Budget Assumptions
  // ---------------------------------------------------------------------------

  async getBudgetAssumptions() {
    const setting = await this.prisma.platformSetting.findUnique({
      where: { key: BUDGET_SETTING_KEY },
    });
    if (!setting) {
      return { assumptions: null, computed: null };
    }
    const a = setting.value as unknown as UpdatePilotBudgetDto;
    return this.computeBudget(a);
  }

  private computeBudget(a: UpdatePilotBudgetDto) {
    const monthlyOperatingCost = round2(
      a.cloudAndHosting +
        a.marketing +
        a.restaurantAcquisition +
        a.deliveryOperations +
        a.customerSupport +
        a.paymentGatewayFixed +
        a.refundsAndPromotions +
        a.legalAndCompliance +
        a.miscellaneous,
    );
    const estimatedMonthlyContribution = round2(
      a.assumedMonthlyOrders * a.assumedContributionPerOrder,
    );
    const monthlyNetPosition = round2(
      estimatedMonthlyContribution - monthlyOperatingCost,
    );
    const breakEvenOrders =
      a.assumedContributionPerOrder > 0
        ? Math.ceil(monthlyOperatingCost / a.assumedContributionPerOrder)
        : null;

    return {
      assumptions: a,
      computed: {
        monthlyOperatingCost,
        estimatedMonthlyContribution,
        monthlyNetPosition,
        breakEvenOrderVolume: breakEvenOrders,
        monthlyCashRequirement: monthlyNetPosition < 0 ? round2(Math.abs(monthlyNetPosition)) : 0,
      },
      disclaimer:
        'Planning assumptions only — NOT actual accounting expenses or guaranteed revenue.',
    };
  }

  async updateBudgetAssumptions(adminId: string, dto: UpdatePilotBudgetDto) {
    await this.prisma.platformSetting.upsert({
      where: { key: BUDGET_SETTING_KEY },
      create: {
        key: BUDGET_SETTING_KEY,
        value: dto as unknown as Prisma.InputJsonValue,
        description: 'Configurable Indore pilot monthly budget assumptions',
        updatedBy: adminId,
      },
      update: {
        value: dto as unknown as Prisma.InputJsonValue,
        updatedBy: adminId,
      },
    });
    await this.logAudit(
      adminId,
      'PILOT_BUDGET_UPDATED',
      'PlatformSetting',
      BUDGET_SETTING_KEY,
      { assumedMonthlyOrders: dto.assumedMonthlyOrders },
    );
    return this.computeBudget(dto);
  }

  // ---------------------------------------------------------------------------
  // 10. Structured Pilot Feedback
  // ---------------------------------------------------------------------------

  submitFeedback(userId: string, dto: CreatePilotFeedbackDto) {
    return this.prisma.pilotFeedback.create({
      data: {
        userId,
        orderId: dto.orderId ?? null,
        category: dto.category,
        rating: dto.rating ?? null,
        comment: dto.comment.trim(),
      },
    });
  }

  async listFeedbackAndTrends() {
    const [items, byCategory] = await Promise.all([
      this.prisma.pilotFeedback.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.pilotFeedback.groupBy({
        by: ['category'],
        _count: { id: true },
        _avg: { rating: true },
      }),
    ]);

    return {
      trends: byCategory.map((g) => ({
        category: g.category,
        count: g._count.id,
        avgRating: g._avg.rating ? round2(g._avg.rating) : null,
      })),
      items,
    };
  }
}
