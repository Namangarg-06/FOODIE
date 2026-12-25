import { ApprovalStatus } from '@biteroute/db';
import { AdminService } from './admin.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('AdminService (revenue separation & audit logs)', () => {
  let service: AdminService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      user: { count: jest.fn().mockResolvedValue(10), update: jest.fn() },
      restaurant: { count: jest.fn().mockResolvedValue(3), update: jest.fn() },
      deliveryPartner: { count: jest.fn().mockResolvedValue(4), update: jest.fn() },
      restaurantPartner: { count: jest.fn().mockResolvedValue(1), update: jest.fn() },
      order: {
        count: jest.fn().mockResolvedValue(5),
        findMany: jest.fn().mockResolvedValue([
          {
            totalAmount: '1000.00',
            subtotal: '900.00',
            deliveryFee: '50.00',
            platformFee: '10.00',
            restaurant: { commissionPercent: '15.00' },
          },
        ]),
        groupBy: jest.fn().mockResolvedValue([]),
      },
      customerSubscription: { count: jest.fn().mockResolvedValue(2) },
      adminAuditLog: { create: jest.fn().mockResolvedValue({}) },
    };
    service = new AdminService(prisma as PrismaService);
  });

  it('never counts entire Gross Order Value as platform revenue', async () => {
    const dash = await service.getDashboard();
    // 15% of 900 = 135 commission + 10 platformFee = 145 platformRevenue
    expect(dash.financials.grossOrderValue).toBe(1000);
    expect(dash.financials.commissionEarned).toBe(135);
    expect(dash.financials.platformFees).toBe(10);
    expect(dash.financials.platformRevenue).toBe(145);
    expect(dash.financials.restaurantPayable).toBe(805); // 1000 - 50 - 145
  });

  it('writes an immutable audit log entry when approving a restaurant partner', async () => {
    prisma.restaurantPartner.update.mockResolvedValue({
      id: 'rp-1',
      approvalStatus: ApprovalStatus.APPROVED,
    });

    await service.updatePartnerApproval('admin-1', 'rp-1', {
      status: ApprovalStatus.APPROVED,
    });

    expect(prisma.adminAuditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          adminId: 'admin-1',
          action: 'PARTNER_APPROVED',
          entityType: 'RESTAURANT_PARTNER',
          entityId: 'rp-1',
        }),
      }),
    );
  });
});
