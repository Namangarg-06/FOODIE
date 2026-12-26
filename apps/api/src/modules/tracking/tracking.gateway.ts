import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { UserRole } from '@biteroute/db';
import { AuthUser } from '../../common/types/auth-user.type';
import { TrackingService } from './tracking.service';

@WebSocketGateway({
  cors: {
    origin: (process.env.CORS_ORIGINS ?? 'http://localhost:3000,http://localhost:3001')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    credentials: true,
  },
})
export class TrackingGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(TrackingGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly trackingService: TrackingService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        (client.handshake.auth?.token as string | undefined) ||
        client.handshake.headers.authorization?.replace(/^Bearer\s+/i, '');

      if (!token) {
        client.disconnect(true);
        return;
      }

      const payload = await this.jwtService.verifyAsync<{
        sub: string;
        role: UserRole;
        type: string;
      }>(token, {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
      });

      if (payload.type !== 'access') {
        client.disconnect(true);
        return;
      }

      client.data.user = {
        id: payload.sub,
        role: payload.role,
        email: null,
        phone: null,
      } satisfies AuthUser;
    } catch {
      this.logger.warn(`Rejected unauthenticated WebSocket client: ${client.id}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Socket disconnected: ${client.id}`);
  }

  @SubscribeMessage('join:order')
  async handleJoinOrder(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { orderId: string },
  ) {
    const user = client.data.user as AuthUser | undefined;
    if (!user || !body?.orderId) throw new WsException('Unauthorized');

    const allowed = await this.trackingService.canJoinOrderRoom(user, body.orderId);
    if (!allowed) {
      throw new WsException('Not authorized to track this order.');
    }

    await client.join(`order:${body.orderId}`);
    return { joined: true, room: `order:${body.orderId}` };
  }

  @SubscribeMessage('join:admin-live')
  async handleJoinAdminLive(@ConnectedSocket() client: Socket) {
    const user = client.data.user as AuthUser | undefined;
    if (!user || user.role !== UserRole.ADMIN) {
      throw new WsException('Admin access required.');
    }
    await client.join('admin:live');
    return { joined: true, room: 'admin:live' };
  }

  @SubscribeMessage('rider:location')
  async handleRiderLocation(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: {
      assignmentId: string;
      latitude: number;
      longitude: number;
      heading?: number;
      speedKmh?: number;
    },
  ) {
    const user = client.data.user as AuthUser | undefined;
    if (!user) throw new WsException('Unauthorized');

    const update = await this.trackingService.recordAuthorizedRiderLocation(
      user,
      payload,
    );

    // Broadcast strictly to the authorized order room and admin overview room
    this.server.to(`order:${update.orderId}`).emit('rider.location_updated', update);
    this.server.to('admin:live').emit('rider.location_updated', {
      ...update,
      // Approximate coords for admin dashboard overview
      latitude: Math.round(update.latitude * 1000) / 1000,
      longitude: Math.round(update.longitude * 1000) / 1000,
    });

    return { ok: true, recordedAt: update.recordedAt };
  }

  emitOrderEvent(orderId: string, event: string, data: Record<string, unknown>) {
    this.server.to(`order:${orderId}`).emit(event, data);
    this.server.to('admin:live').emit(event, { orderId, ...data });
  }
}
