import { ForbiddenException } from '@nestjs/common';
import { UserRole } from '@biteroute/db';
import { SupportService } from './support.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('SupportService (privacy & access control)', () => {
  let service: SupportService;
  let prisma: any;
  let notifications: { createEvent: jest.Mock };

  beforeEach(() => {
    prisma = {
      supportTicket: { findUnique: jest.fn() },
      supportMessage: { create: jest.fn() },
    };
    notifications = { createEvent: jest.fn().mockResolvedValue({}) };
    service = new SupportService(
      prisma as PrismaService,
      notifications as unknown as NotificationsService,
    );
  });

  it('hides internal notes from customers', async () => {
    prisma.supportTicket.findUnique.mockResolvedValue({
      id: 't1',
      userId: 'c1',
      messages: [],
      history: [],
    });
    await service.getTicketDetail(
      { id: 'c1', role: UserRole.CUSTOMER, email: null, phone: null },
      't1',
    );
    expect(prisma.supportTicket.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          messages: expect.objectContaining({
            where: { isInternalNote: false },
          }),
        }),
      }),
    );
  });

  it('blocks unrelated customers from viewing someone else ticket', async () => {
    prisma.supportTicket.findUnique.mockResolvedValue({
      id: 't1',
      userId: 'owner-user',
      messages: [],
      history: [],
    });
    await expect(
      service.getTicketDetail(
        { id: 'attacker', role: UserRole.CUSTOMER, email: null, phone: null },
        't1',
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});
