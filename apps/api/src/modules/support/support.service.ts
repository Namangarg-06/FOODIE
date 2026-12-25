import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import {
  SupportTicketStatus,
  TicketPriority,
  UserRole,
} from '@biteroute/db';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuthUser } from '../../common/types/auth-user.type';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SupportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async createTicket(
    userId: string,
    dto: {
      orderId?: string;
      category: string;
      subject: string;
      description: string;
      priority?: TicketPriority;
    },
  ) {
    const ticketNumber = `TKT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const ticket = await this.prisma.supportTicket.create({
      data: {
        ticketNumber,
        userId,
        orderId: dto.orderId,
        category: dto.category.trim(),
        subject: dto.subject.trim(),
        description: dto.description.trim(),
        priority: dto.priority ?? TicketPriority.MEDIUM,
        status: SupportTicketStatus.OPEN,
        history: {
          create: {
            actorId: userId,
            toStatus: SupportTicketStatus.OPEN,
            note: 'Ticket opened by user.',
          },
        },
      },
    });

    await this.notifications.createEvent({
      userId,
      title: 'Support Ticket Created',
      body: `Ticket ${ticketNumber} has been logged.`,
      type: 'TICKET_CREATED',
      data: { ticketId: ticket.id },
    });

    return ticket;
  }

  listMyTickets(userId: string) {
    return this.prisma.supportTicket.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  /**
   * STRICT PRIVACY: internal agent notes (`isInternalNote: true`) are NEVER
   * returned to customers or partners — only ADMIN sees them!
   */
  async getTicketDetail(user: AuthUser, ticketId: string) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
      include: {
        messages: {
          where: user.role === UserRole.ADMIN ? {} : { isInternalNote: false },
          orderBy: { createdAt: 'asc' },
        },
        history: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!ticket) throw new NotFoundException('Support ticket not found.');
    if (user.role !== UserRole.ADMIN && ticket.userId !== user.id) {
      throw new ForbiddenException('You do not have access to this ticket.');
    }
    return ticket;
  }

  async addMessage(
    user: AuthUser,
    ticketId: string,
    dto: { message: string; attachmentUrls?: string[]; isInternalNote?: boolean },
  ) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
      select: { id: true, userId: true, ticketNumber: true },
    });
    if (!ticket) throw new NotFoundException('Support ticket not found.');

    const isAdmin = user.role === UserRole.ADMIN;
    if (!isAdmin && ticket.userId !== user.id) {
      throw new ForbiddenException('You do not have access to this ticket.');
    }
    const isInternalNote = isAdmin ? Boolean(dto.isInternalNote) : false;

    const msg = await this.prisma.supportMessage.create({
      data: {
        ticketId,
        senderId: user.id,
        senderRole: user.role,
        message: dto.message.trim(),
        attachmentUrls: dto.attachmentUrls ?? [],
        isInternalNote,
      },
    });

    if (isAdmin && !isInternalNote) {
      await this.notifications.createEvent({
        userId: ticket.userId,
        title: 'Support Reply Received',
        body: `You have a new message on ticket ${ticket.ticketNumber}.`,
        type: 'TICKET_REPLY',
        data: { ticketId },
      });
    }

    return msg;
  }

  async transitionTicket(
    adminId: string,
    ticketId: string,
    status: SupportTicketStatus,
    note?: string,
    priority?: TicketPriority,
  ) {
    const existing = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });
    if (!existing) throw new NotFoundException('Support ticket not found.');

    const updated = await this.prisma.$transaction(async (tx) => {
      const next = await tx.supportTicket.update({
        where: { id: ticketId },
        data: {
          status,
          ...(priority ? { priority } : {}),
          ...(status === SupportTicketStatus.ASSIGNED ? { assignedToId: adminId } : {}),
          ...(note ? { resolutionNote: note.trim() } : {}),
        },
      });
      await tx.supportTicketHistory.create({
        data: {
          ticketId,
          actorId: adminId,
          fromStatus: existing.status,
          toStatus: status,
          note: note?.trim(),
        },
      });
      return next;
    });

    await this.notifications.createEvent({
      userId: existing.userId,
      title: 'Support Ticket Update',
      body: `Ticket ${existing.ticketNumber} is now ${status.replace(/_/g, ' ')}.`,
      type: `TICKET_${status}`,
      data: { ticketId, status },
    });
    return updated;
  }

  async getQualityAnalytics() {
    const [restAvg, riderAvg, openTickets, resolvedTickets, byCategory] =
      await Promise.all([
        this.prisma.review.aggregate({
          where: { isVisible: true },
          _avg: { restaurantRating: true },
          _count: { _all: true },
        }),
        this.prisma.review.aggregate({
          where: { isVisible: true, deliveryRating: { not: null } },
          _avg: { deliveryRating: true },
        }),
        this.prisma.supportTicket.count({
          where: {
            status: {
              in: [
                SupportTicketStatus.OPEN,
                SupportTicketStatus.ASSIGNED,
                SupportTicketStatus.IN_PROGRESS,
                SupportTicketStatus.ESCALATED,
              ],
            },
          },
        }),
        this.prisma.supportTicket.count({
          where: { status: SupportTicketStatus.RESOLVED },
        }),
        this.prisma.supportTicket.groupBy({
          by: ['category'],
          _count: { _all: true },
        }),
      ]);

    return {
      avgRestaurantRating: Number((restAvg._avg.restaurantRating ?? 0).toFixed(2)),
      avgDeliveryRating: Number((riderAvg._avg.deliveryRating ?? 0).toFixed(2)),
      totalReviews: restAvg._count._all,
      openTickets,
      resolvedTickets,
      ticketsByCategory: byCategory.map((c) => ({
        category: c.category,
        count: c._count._all,
      })),
    };
  }
}
