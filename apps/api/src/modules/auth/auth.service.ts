import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomInt } from 'crypto';
import {
  ApprovalStatus,
  UserRole,
  VerificationPurpose,
} from '@biteroute/db';
import { PrismaService } from '../../prisma/prisma.service';
import { hashSecret, verifySecret } from '../../common/utils/password.util';
import {
  LoginDto,
  RegisterCustomerDto,
  RegisterDeliveryPartnerDto,
  RegisterRestaurantPartnerDto,
  RequestOtpDto,
  ResetPasswordDto,
  VerifyOtpDto,
} from './dto/auth.dto';
import { VerificationDeliveryService } from './verification-delivery.service';

const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MINUTES = 15;
const OTP_TTL_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;
const REFRESH_TOKEN_DAYS = 7;

interface SessionMeta {
  deviceInfo?: string;
  ipAddress?: string;
  userAgent?: string;
}

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function isEmail(value: string): boolean {
  return value.includes('@');
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly delivery: VerificationDeliveryService,
  ) {}

  // ---------------------------------------------------------------------------
  // REGISTRATION (Separate explicit routes — never self-register as ADMIN)
  // ---------------------------------------------------------------------------

  async registerCustomer(dto: RegisterCustomerDto, meta?: SessionMeta) {
    this.ensureEmailOrPhone(dto.email, dto.phone);
    await this.ensureUniqueIdentity(dto.email, dto.phone);

    const passwordHash = await hashSecret(dto.password);
    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          fullName: dto.fullName.trim(),
          email: dto.email?.trim().toLowerCase() ?? null,
          phone: dto.phone?.trim() ?? null,
          passwordHash,
          role: UserRole.CUSTOMER,
          isVerified: false,
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          isVerified: true,
          emailVerifiedAt: true,
          phoneVerifiedAt: true,
          createdAt: true,
        },
      });
      await tx.customerProfile.create({ data: { userId: created.id } });
      await tx.cart.create({ data: { userId: created.id } });
      return created;
    });

    const tokens = await this.issueTokens(user.id, user.role, meta);
    return { user, tokens };
  }

  async registerRestaurantPartner(
    dto: RegisterRestaurantPartnerDto,
    meta?: SessionMeta,
  ) {
    this.ensureEmailOrPhone(dto.email, dto.phone);
    await this.ensureUniqueIdentity(dto.email, dto.phone);

    const passwordHash = await hashSecret(dto.password);
    const result = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          fullName: dto.fullName.trim(),
          email: dto.email?.trim().toLowerCase() ?? null,
          phone: dto.phone?.trim() ?? null,
          passwordHash,
          role: UserRole.RESTAURANT_PARTNER,
          isVerified: false,
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          isVerified: true,
          createdAt: true,
        },
      });

      // Security rule: NEVER auto-approve a partner after registration!
      const partner = await tx.restaurantPartner.create({
        data: {
          userId: user.id,
          businessName: dto.businessName.trim(),
          ownerPanNumber: dto.ownerPanNumber?.trim().toUpperCase(),
          gstNumber: dto.gstNumber?.trim().toUpperCase(),
          fssaiNumber: dto.fssaiNumber?.trim(),
          approvalStatus: ApprovalStatus.PENDING,
        },
        select: {
          id: true,
          businessName: true,
          approvalStatus: true,
          createdAt: true,
        },
      });

      return { user, partner };
    });

    const tokens = await this.issueTokens(result.user.id, result.user.role, meta);
    return { ...result, tokens };
  }

  async registerDeliveryPartner(
    dto: RegisterDeliveryPartnerDto,
    meta?: SessionMeta,
  ) {
    this.ensureEmailOrPhone(dto.email, dto.phone);
    await this.ensureUniqueIdentity(dto.email, dto.phone);

    const passwordHash = await hashSecret(dto.password);
    const result = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          fullName: dto.fullName.trim(),
          email: dto.email?.trim().toLowerCase() ?? null,
          phone: dto.phone?.trim() ?? null,
          passwordHash,
          role: UserRole.DELIVERY_PARTNER,
          isVerified: false,
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          isVerified: true,
          createdAt: true,
        },
      });

      // Security rule: NEVER auto-approve a delivery partner after registration!
      const deliveryPartner = await tx.deliveryPartner.create({
        data: {
          userId: user.id,
          vehicleType: dto.vehicleType,
          vehicleNumber: dto.vehicleNumber?.trim().toUpperCase(),
          licenseNumber: dto.licenseNumber?.trim().toUpperCase(),
          approvalStatus: ApprovalStatus.PENDING,
          isOnline: false,
        },
        select: {
          id: true,
          vehicleType: true,
          approvalStatus: true,
          isOnline: true,
          createdAt: true,
        },
      });

      return { user, deliveryPartner };
    });

    const tokens = await this.issueTokens(result.user.id, result.user.role, meta);
    return { ...result, tokens };
  }

  // ---------------------------------------------------------------------------
  // LOGIN & LOCKOUT PROTECTION
  // ---------------------------------------------------------------------------

  async login(dto: LoginDto, meta?: SessionMeta) {
    return this.performLogin(dto, false, meta);
  }

  async adminLogin(dto: LoginDto, meta?: SessionMeta) {
    return this.performLogin(dto, true, meta);
  }

  private async performLogin(
    dto: LoginDto,
    requireAdmin: boolean,
    meta?: SessionMeta,
  ) {
    const trimmed = dto.identifier.trim();
    const normalizedEmail = trimmed.toLowerCase();

    const user = await this.prisma.user.findFirst({
      where: {
        deletedAt: null,
        OR: [{ email: normalizedEmail }, { phone: trimmed }],
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        isVerified: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
        failedLoginAttempts: true,
        lockedUntil: true,
        passwordHash: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new ForbiddenException(
        'Account is temporarily locked due to repeated failed login attempts. Please try again later.',
      );
    }

    const valid = await verifySecret(dto.password, user.passwordHash);
    if (!valid) {
      const nextAttempts = user.failedLoginAttempts + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_LOGINS;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: shouldLock ? 0 : nextAttempts,
          lockedUntil: shouldLock
            ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
            : null,
        },
      });
      throw new UnauthorizedException('Invalid credentials.');
    }

    if (requireAdmin && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Admin access required.');
    }

    if (!requireAdmin && user.role === UserRole.ADMIN) {
      throw new ForbiddenException('Please use the dedicated admin login endpoint.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    });

    const tokens = await this.issueTokens(user.id, user.role, {
      ...meta,
      deviceInfo: dto.deviceInfo ?? meta?.deviceInfo,
    });

    const { passwordHash: _p, failedLoginAttempts: _f, lockedUntil: _l, ...safeUser } = user;
    return { user: safeUser, tokens };
  }

  // ---------------------------------------------------------------------------
  // OTP VERIFICATION & PASSWORD RESET (No hardcoded OTPs, no plaintext storage)
  // ---------------------------------------------------------------------------

  async requestOtp(dto: RequestOtpDto) {
    const neutralMessage =
      'If a matching account exists, a verification code has been processed.';
    const target = isEmail(dto.target)
      ? dto.target.trim().toLowerCase()
      : dto.target.trim();

    const user = await this.prisma.user.findFirst({
      where: {
        deletedAt: null,
        OR: [{ email: target }, { phone: target }],
      },
      select: { id: true, email: true, phone: true },
    });

    if (!user) {
      return { message: neutralMessage };
    }

    // Invalidate previous unconsumed codes for same user & purpose
    await this.prisma.verificationCode.updateMany({
      where: { userId: user.id, purpose: dto.purpose, consumedAt: null },
      data: { consumedAt: new Date() },
    });

    // Cryptographically secure 6-digit OTP (never hardcoded!)
    const otp = randomInt(100000, 1000000).toString();
    const codeHash = await hashSecret(otp);
    const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

    await this.prisma.verificationCode.create({
      data: {
        userId: user.id,
        target,
        purpose: dto.purpose,
        codeHash,
        expiresAt,
      },
    });

    const deliveryResult = isEmail(target)
      ? await this.delivery.sendEmailOtp(target, otp, dto.purpose)
      : await this.delivery.sendSmsOtp(target, otp, dto.purpose);

    return {
      message: neutralMessage,
      delivery: {
        channel: deliveryResult.channel,
        dispatched: deliveryResult.delivered,
        ...(deliveryResult.delivered
          ? {}
          : {
              setupHint:
                deliveryResult.channel === 'SMS'
                  ? 'Configure SMS_PROVIDER (Twilio/MSG91) for real SMS delivery.'
                  : 'Start Mailpit via "pnpm infra:up" or configure SMTP_HOST.',
            }),
      },
    };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const target = isEmail(dto.target)
      ? dto.target.trim().toLowerCase()
      : dto.target.trim();

    const record = await this.validateAndConsumeOtp(target, dto.purpose, dto.code);

    if (dto.purpose === VerificationPurpose.EMAIL_VERIFICATION) {
      await this.prisma.user.update({
        where: { id: record.userId },
        data: { emailVerifiedAt: new Date(), isVerified: true },
      });
    } else if (dto.purpose === VerificationPurpose.PHONE_VERIFICATION) {
      await this.prisma.user.update({
        where: { id: record.userId },
        data: { phoneVerifiedAt: new Date(), isVerified: true },
      });
    }

    return { verified: true, purpose: dto.purpose };
  }

  async forgotPassword(identifier: string) {
    return this.requestOtp({
      target: identifier,
      purpose: VerificationPurpose.PASSWORD_RESET,
    });
  }

  async resetPassword(dto: ResetPasswordDto) {
    const target = isEmail(dto.identifier)
      ? dto.identifier.trim().toLowerCase()
      : dto.identifier.trim();

    const record = await this.validateAndConsumeOtp(
      target,
      VerificationPurpose.PASSWORD_RESET,
      dto.code,
    );

    const passwordHash = await hashSecret(dto.newPassword);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: record.userId },
        data: {
          passwordHash,
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      });
      // Security: revoke ALL existing sessions after password reset!
      await tx.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });

    return { passwordReset: true };
  }

  private async validateAndConsumeOtp(
    target: string,
    purpose: VerificationPurpose,
    code: string,
  ) {
    const record = await this.prisma.verificationCode.findFirst({
      where: {
        target,
        purpose,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record || record.expiresAt < new Date()) {
      throw new BadRequestException('Verification code is invalid or expired.');
    }

    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      throw new ForbiddenException(
        'Too many invalid attempts. Please request a new code.',
      );
    }

    const matches = await verifySecret(code, record.codeHash);
    if (!matches) {
      await this.prisma.verificationCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Verification code is invalid or expired.');
    }

    await this.prisma.verificationCode.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });

    return record;
  }

  // ---------------------------------------------------------------------------
  // TOKEN ROTATION & SESSION MANAGEMENT
  // ---------------------------------------------------------------------------

  async refresh(refreshToken: string, meta?: SessionMeta) {
    const tokenHash = sha256(refreshToken);

    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: { id: true, role: true, isActive: true, deletedAt: true },
        },
      },
    });

    if (
      !stored ||
      stored.revokedAt ||
      stored.expiresAt < new Date() ||
      !stored.user.isActive ||
      stored.user.deletedAt
    ) {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(stored.user.id, stored.user.role, meta);
  }

  async logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      await this.prisma.refreshToken.updateMany({
        where: { userId, tokenHash: sha256(refreshToken), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } else {
      await this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return { loggedOut: true };
  }

  async listSessions(userId: string) {
    return this.prisma.refreshToken.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        deviceInfo: true,
        ipAddress: true,
        userAgent: true,
        expiresAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revokeSession(userId: string, sessionId: string) {
    const session = await this.prisma.refreshToken.findFirst({
      where: { id: sessionId, userId, revokedAt: null },
      select: { id: true },
    });
    if (!session) {
      throw new NotFoundException('Active session not found.');
    }
    await this.prisma.refreshToken.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    return { revoked: true };
  }

  // ---------------------------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------------------------

  private ensureEmailOrPhone(email?: string, phone?: string) {
    if (!email && !phone) {
      throw new BadRequestException(
        'Please provide at least an email address or phone number.',
      );
    }
  }

  private async ensureUniqueIdentity(email?: string, phone?: string) {
    const normalizedEmail = email?.trim().toLowerCase();
    const trimmedPhone = phone?.trim();
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          ...(normalizedEmail ? [{ email: normalizedEmail }] : []),
          ...(trimmedPhone ? [{ phone: trimmedPhone }] : []),
        ],
      },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(
        'An account with this email or phone already exists.',
      );
    }
  }

  private async issueTokens(
    userId: string,
    role: UserRole,
    meta?: SessionMeta,
  ) {
    const accessToken = await this.jwtService.signAsync(
      { sub: userId, role, type: 'access' },
      {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '15m'),
      },
    );

    const refreshToken = randomBytes(48).toString('hex');
    const expiresAt = new Date(
      Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
    );

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: sha256(refreshToken),
        deviceInfo: meta?.deviceInfo,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent?.slice(0, 500),
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '15m'),
    };
  }
}
