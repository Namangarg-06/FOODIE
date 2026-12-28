import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "../config/prisma";
import { sendOtpSms } from "../config/sms";
import { AppError } from "../middleware/error";
import { AuthRequest, requireAuth } from "../middleware/auth";
import { hashToken, issueTokenPair, verifyRefreshToken } from "../utils/jwt";
import { generateCode, generateNumericOtp, hashOtp, verifyOtpHash } from "../utils/otp";

const router = Router();

const sendOtpSchema = z.object({
  phone: z.string().min(10).max(15),
  purpose: z.enum(["LOGIN", "SIGNUP"]).default("LOGIN"),
});

router.post("/otp/send", async (req, res, next) => {
  try {
    const body = sendOtpSchema.parse(req.body);
    const code = generateNumericOtp(4);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await prisma.otpCode.create({
      data: { phone: body.phone, codeHash: hashOtp(code), purpose: body.purpose, expiresAt },
    });

    const sms = await sendOtpSms(body.phone, code);
    res.json({
      success: true,
      message: sms.mode === "SMS" ? "OTP sent via SMS to your phone" : "OTP generated in sandbox mode",
      smsMode: sms.mode,
      ...(sms.mode === "SANDBOX" ? { sandboxOtp: code } : {}),
    });
  } catch (err) {
    next(err);
  }
});

const verifyOtpSchema = z.object({
  phone: z.string().min(10).max(15),
  code: z.string().length(4),
  name: z.string().min(2).max(80).optional(),
  referralCode: z.string().optional(),
});

router.post("/otp/verify", async (req, res, next) => {
  try {
    const body = verifyOtpSchema.parse(req.body);
    const otp = await prisma.otpCode.findFirst({
      where: { phone: body.phone, consumed: false, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    });
    if (!otp || otp.attempts >= 5) throw new AppError("OTP expired or too many attempts", 400);
    if (!verifyOtpHash(body.code, otp.codeHash)) {
      await prisma.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
      throw new AppError("Invalid OTP", 400);
    }
    await prisma.otpCode.update({ where: { id: otp.id }, data: { consumed: true } });

    let user = await prisma.user.findUnique({ where: { phone: body.phone } });
    if (user && !user.isActive) {
      throw new AppError("Account suspended by DINE FAST admin", 403);
    }
    if (!user) {
      let referredById: string | undefined;
      if (body.referralCode) {
        const ref = await prisma.user.findUnique({ where: { referralCode: body.referralCode.toUpperCase() } });
        if (ref) referredById = ref.id;
      }
      user = await prisma.user.create({
        data: {
          phone: body.phone,
          name: body.name || "DINE FAST Foodie",
          role: UserRole.CUSTOMER,
          referralCode: generateCode("DF", 6),
          referredById,
        },
      });
    }
    const tokens = await issueTokenPair(user.id, user.role);
    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          phone: user.phone,
          email: user.email,
          role: user.role,
          referralCode: user.referralCode,
          rewardPoints: user.rewardPoints,
        },
        ...tokens,
      },
    });
  } catch (err) {
    next(err);
  }
});

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  phone: z.string().min(10).max(15),
  email: z.string().email(),
  password: z.string().min(6).max(64),
  role: z.enum(["CUSTOMER", "RESTAURANT_OWNER", "DELIVERY_PARTNER"]).default("CUSTOMER"),
  referralCode: z.string().optional(),
});

router.post("/register", async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);
    const existing = await prisma.user.findFirst({
      where: { OR: [{ phone: body.phone }, { email: body.email }] },
    });
    if (existing) throw new AppError("Account with this phone or email already exists", 409);

    let referredById: string | undefined;
    if (body.referralCode) {
      const ref = await prisma.user.findUnique({ where: { referralCode: body.referralCode.toUpperCase() } });
      if (ref) referredById = ref.id;
    }

    const passwordHash = await bcrypt.hash(body.password, 10);
    const user = await prisma.user.create({
      data: {
        name: body.name,
        phone: body.phone,
        email: body.email,
        passwordHash,
        role: body.role as UserRole,
        referralCode: generateCode("DF", 6),
        referredById,
      },
    });

    if (user.role === UserRole.DELIVERY_PARTNER) {
      await prisma.deliveryPartner.create({
        data: { userId: user.id, approvalStatus: "PENDING" },
      });
    }

    const tokens = await issueTokenPair(user.id, user.role);
    res.status(201).json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          phone: user.phone,
          email: user.email,
          role: user.role,
          referralCode: user.referralCode,
          rewardPoints: user.rewardPoints,
        },
        ...tokens,
      },
    });
  } catch (err) {
    next(err);
  }
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post("/login", async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !user.passwordHash) throw new AppError("Invalid email or password", 401);
    const ok = await bcrypt.compare(body.password, user.passwordHash);
    if (!ok) throw new AppError("Invalid email or password", 401);
    if (!user.isActive) throw new AppError("Account suspended", 403);
    const tokens = await issueTokenPair(user.id, user.role);
    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          phone: user.phone,
          email: user.email,
          role: user.role,
          referralCode: user.referralCode,
          rewardPoints: user.rewardPoints,
        },
        ...tokens,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/refresh", async (req, res, next) => {
  try {
    const refreshToken = z.string().min(10).parse(req.body?.refreshToken);
    const payload = verifyRefreshToken(refreshToken);
    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(refreshToken) },
    });
    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      throw new AppError("Invalid or revoked refresh token", 401);
    }
    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revoked: true } });
    const tokens = await issueTokenPair(payload.sub, payload.role);
    res.json({ success: true, data: tokens });
  } catch (err) {
    next(err);
  }
});

router.post("/change-password", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const body = z
      .object({
        currentPassword: z.string().min(1),
        newPassword: z.string().min(8).max(64),
      })
      .parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user || !user.passwordHash) throw new AppError("Account does not use password login", 400);
    const ok = await bcrypt.compare(body.currentPassword, user.passwordHash);
    if (!ok) throw new AppError("Current password is incorrect", 401);
    const passwordHash = await bcrypt.hash(body.newPassword, 10);
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
      prisma.refreshToken.updateMany({ where: { userId: user.id }, data: { revoked: true } }),
      prisma.auditLog.create({
        data: { actorId: user.id, action: "CHANGE_PASSWORD", entity: "user", entityId: user.id },
      }),
    ]);
    res.json({ success: true, message: "Password updated. All other sessions have been signed out." });
  } catch (err) {
    next(err);
  }
});

router.post("/logout", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const refreshToken = req.body?.refreshToken;
    if (typeof refreshToken === "string") {
      await prisma.refreshToken.updateMany({
        where: { tokenHash: hashToken(refreshToken), userId: req.user!.id },
        data: { revoked: true },
      });
    }
    res.json({ success: true, message: "Logged out" });
  } catch (err) {
    next(err);
  }
});

router.get("/me", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        referralCode: true,
        rewardPoints: true,
        staffPerm: true,
      },
    });
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

export default router;
