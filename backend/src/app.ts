import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { swaggerSpec } from "./config/swagger";
import { AuthRequest } from "./middleware/auth";
import { errorHandler } from "./middleware/error";

import authRoutes from "./routes/auth.routes";
import catalogRoutes from "./routes/catalog.routes";
import addressRoutes from "./routes/address.routes";
import cartRoutes from "./routes/cart.routes";
import orderRoutes from "./routes/order.routes";
import paymentRoutes from "./routes/payment.routes";
import partnerRoutes from "./routes/partner.routes";
import deliveryRoutes from "./routes/delivery.routes";
import engagementRoutes from "./routes/engagement.routes";
import adminRoutes from "./routes/admin.routes";
import uploadRoutes from "./routes/upload.routes";
import subscriptionRoutes from "./routes/subscription.routes";

export const app = express();

const apiHelmet = helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
});
const docsHelmet = helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
});
app.use((req, res, next) =>
  req.path.startsWith("/api-docs") ? docsHelmet(req, res, next) : apiHelmet(req, res, next),
);
app.use(
  cors({
    origin: env.CORS_ORIGINS,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Idempotency-Key"],
  }),
);
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 150,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path.startsWith("/api-docs"),
  }),
);

// Preserve rawBody for Razorpay webhook HMAC-SHA256 verification
app.use(
  express.json({
    limit: "2mb",
    verify: (req, _res, buf) => {
      (req as AuthRequest).rawBody = buf;
    },
  }),
);

app.get("/api-docs.json", (_req, res) => {
  res.json(swaggerSpec);
});
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customSiteTitle: "DINE FAST API Docs",
  }),
);

app.get("/api/v1/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      success: true,
      brand: "DINE FAST",
      tagline: "Food at Your Doorstep.",
      db: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    // Neon free-tier compute can take 2-4s to wake up from idle — retry once
    try {
      await prisma.$connect();
      await prisma.$queryRaw`SELECT 1`;
      res.json({
        success: true,
        brand: "DINE FAST",
        tagline: "Food at Your Doorstep.",
        db: "connected",
        wokeFromIdle: true,
        timestamp: new Date().toISOString(),
      });
    } catch (retryErr) {
      console.error("[HEALTH DB ERROR]", retryErr || err);
      res.status(503).json({
        success: false,
        db: "disconnected",
        error: retryErr instanceof Error ? retryErr.message : "Database unreachable",
      });
    }
  }
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/catalog", catalogRoutes);
app.use("/api/v1/addresses", addressRoutes);
app.use("/api/v1/cart", cartRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/payments", paymentRoutes);
app.use("/api/v1/partner", partnerRoutes);
app.use("/api/v1/delivery", deliveryRoutes);
app.use("/api/v1/engagement", engagementRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/uploads", uploadRoutes);
app.use("/api/v1/subscriptions", subscriptionRoutes);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Endpoint not found" });
});

app.use(errorHandler);
