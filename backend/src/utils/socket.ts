import { Server as HttpServer } from "http";
import { Server as SocketServer } from "socket.io";
import { env } from "../config/env";
import { verifyAccessToken } from "./jwt";
import { prisma } from "../config/prisma";

let io: SocketServer | null = null;

export function initSocket(server: HttpServer): SocketServer {
  io = new SocketServer(server, {
    cors: {
      origin: env.CORS_ORIGINS,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace("Bearer ", "");
    if (!token) return next(new Error("Unauthorized socket connection"));
    try {
      const payload = verifyAccessToken(String(token));
      socket.data.userId = payload.sub;
      socket.data.role = payload.role;
      next();
    } catch {
      next(new Error("Invalid socket token"));
    }
  });

  io.on("connection", async (socket) => {
    const { userId, role } = socket.data;
    socket.join(`user:${userId}`);
    if (role === "ADMIN" || role === "STAFF") socket.join("admins");

    socket.on("order:join", async (orderId: string) => {
      if (!orderId) return;
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { restaurant: true, assignment: { include: { partner: true } } },
      });
      if (!order) return;
      const allowed =
        role === "ADMIN" ||
        role === "STAFF" ||
        order.userId === userId ||
        order.restaurant.ownerId === userId ||
        order.assignment?.partner.userId === userId;
      if (allowed) socket.join(`order:${orderId}`);
    });

    socket.on("restaurant:join", async (restaurantId: string) => {
      const rest = await prisma.restaurant.findUnique({ where: { id: restaurantId } });
      if (rest && (rest.ownerId === userId || role === "ADMIN" || role === "STAFF")) {
        socket.join(`restaurant:${restaurantId}`);
      }
    });

    socket.on("rider:location", async (payload: { orderId?: string; lat: number; lng: number }) => {
      if (role !== "DELIVERY_PARTNER") return;
      const lat = Number(payload?.lat);
      const lng = Number(payload?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return;
      if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
      const partner = await prisma.deliveryPartner.findUnique({ where: { userId } });
      if (!partner) return;
      await prisma.deliveryPartner.update({
        where: { id: partner.id },
        data: { currentLat: lat, currentLng: lng, lastSeenAt: new Date() },
      });
      if (payload.orderId) {
        const assignment = await prisma.deliveryAssignment.findUnique({
          where: { orderId: payload.orderId },
        });
        if (assignment && assignment.partnerId === partner.id && assignment.status !== "DELIVERED") {
          await prisma.trackingLocation.create({
            data: { partnerId: partner.id, orderId: payload.orderId, lat, lng },
          });
          emitOrderEvent(payload.orderId, "rider:location", {
            orderId: payload.orderId,
            lat,
            lng,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    });
  });

  return io;
}

export function getIO(): SocketServer | null {
  return io;
}

export function emitOrderEvent(orderId: string, event: string, data: unknown): void {
  io?.to(`order:${orderId}`).to("admins").emit(event, data);
}

export function emitRestaurantEvent(restaurantId: string, event: string, data: unknown): void {
  io?.to(`restaurant:${restaurantId}`).to("admins").emit(event, data);
}

export function emitAdminsEvent(event: string, data: unknown): void {
  io?.to("admins").emit(event, data);
}
