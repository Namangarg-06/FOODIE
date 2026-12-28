import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export class AppError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ success: false, message: err.message });
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
    return;
  }
  if (err instanceof Prisma.PrismaClientInitializationError) {
    res.status(503).json({
      success: false,
      code: "DATABASE_UNAVAILABLE",
      message:
        "PostgreSQL database is not connected. Start Docker/PostgreSQL OR set a cloud DATABASE_URL (Neon/Supabase) in backend/.env, then run prisma db push && npm run seed.",
    });
    return;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json({ success: false, message: "A record with this unique value already exists" });
      return;
    }
    if (err.code === "P2025") {
      res.status(404).json({ success: false, message: "Requested record not found" });
      return;
    }
    if (err.code === "P1001" || err.code === "P1002" || err.code === "P2021") {
      res.status(503).json({
        success: false,
        code: "DATABASE_NOT_READY",
        message:
          "Database tables are missing or unreachable. Check DATABASE_URL in backend/.env and run: prisma db push && npm run seed.",
      });
      return;
    }
  }
  console.error("[DINE FAST API ERROR]", err);
  res.status(500).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err instanceof Error
          ? err.message
          : "Internal server error",
  });
}
