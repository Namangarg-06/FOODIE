import { BadRequestException } from '@nestjs/common';
import { LeadStage } from '@biteroute/db';
import { OperatingMode } from './dto/pilot.dto';
import { PilotService, REQUIRED_LAUNCH_CHECKLIST_KEYS } from './pilot.service';

describe('PilotService', () => {
  const makePrisma = () => ({
    adminAuditLog: { create: jest.fn().mockResolvedValue({}) },
    platformSetting: {
      findUnique: jest.fn().mockResolvedValue(null),
      upsert: jest.fn().mockResolvedValue({}),
    },
    restaurantLead: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    deliveryZone: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  });

  it('blocks switching to LIMITED_PILOT without explicit confirmApproval', async () => {
    const prisma = makePrisma();
    const service = new PilotService(prisma as never);

    await expect(
      service.updateOperatingMode('admin-1', {
        mode: OperatingMode.LIMITED_PILOT,
        confirmApproval: false,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks switching to LIMITED_PILOT when launch checklist is incomplete', async () => {
    const prisma = makePrisma();
    const service = new PilotService(prisma as never);

    await expect(
      service.updateOperatingMode('admin-1', {
        mode: OperatingMode.LIMITED_PILOT,
        confirmApproval: true,
        checklist: { productionBackend: true },
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('allows switching to LIMITED_PILOT when all 11 checklist items verified and approved', async () => {
    const prisma = makePrisma();
    const service = new PilotService(prisma as never);
    const fullChecklist: Record<string, boolean> = {};
    for (const k of REQUIRED_LAUNCH_CHECKLIST_KEYS) fullChecklist[k] = true;

    await service.updateOperatingMode('admin-1', {
      mode: OperatingMode.LIMITED_PILOT,
      confirmApproval: true,
      checklist: fullChecklist,
      note: 'Approved for Vijay Nagar pilot',
    });

    expect(prisma.platformSetting.upsert).toHaveBeenCalledTimes(1);
    expect(prisma.adminAuditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'OPERATING_MODE_CHANGED' }),
      }),
    );
  });

  it('blocks marking a restaurant lead ACTIVATED without FSSAI, bank & agreement', async () => {
    const prisma = makePrisma();
    prisma.restaurantLead.findUnique.mockResolvedValue({
      id: 'lead-1',
      stage: LeadStage.DOCUMENTS_COLLECTED,
      fssaiVerified: true,
      bankVerified: false,
      agreementSigned: true,
      menuCollected: true,
      followUpAt: null,
      notes: null,
    });
    const service = new PilotService(prisma as never);

    await expect(
      service.updateLead('admin-1', 'lead-1', { stage: LeadStage.ACTIVATED }),
    ).rejects.toThrow(BadRequestException);
  });

  it('calculates unit economics accurately without treating GOV as platform revenue', () => {
    const prisma = makePrisma();
    const service = new PilotService(prisma as never);

    const res = service.calculateUnitEconomics({
      subtotal: 300,
      deliveryChargeToCustomer: 25,
      platformFee: 5,
      taxAmount: 15,
      commissionPercent: 18,
      riderPayout: 35,
      gatewayFeePercent: 2,
      platformDiscountShare: 20,
      partnerDiscountShare: 0,
      refundAmount: 0,
    });

    expect(res.customerPayment).toBe(325);
    expect(res.platformCommission).toBe(54);
    expect(res.restaurantPayable).toBe(246);
    expect(res.paymentGatewayCharges).toBe(6.5);
    // Inflow: 54 + 25 + 5 = 84; Outflow: 35 + 6.5 + 20 = 61.5 -> 22.5
    expect(res.estimatedPlatformContribution).toBe(22.5);
    expect(res.grossOrderValueIsNotRevenue).toBe(true);
  });
});
