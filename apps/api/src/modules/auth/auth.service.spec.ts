import {
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ApprovalStatus,
  UserRole,
  VehicleType,
  VerificationPurpose,
} from '@biteroute/db';
import { AuthService } from './auth.service';
import { VerificationDeliveryService } from './verification-delivery.service';
import { hashSecret } from '../../common/utils/password.util';
import { PrismaService } from '../../prisma/prisma.service';

describe('AuthService (unit tests)', () => {
  let service: AuthService;
  let prisma: any;
  let jwtService: { signAsync: jest.Mock };
  let configService: { getOrThrow: jest.Mock; get: jest.Mock };
  let delivery: { sendEmailOtp: jest.Mock; sendSmsOtp: jest.Mock };

  beforeEach(() => {
    prisma = {
      user: {
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      customerProfile: { create: jest.fn() },
      cart: { create: jest.fn() },
      restaurantPartner: { create: jest.fn() },
      deliveryPartner: { create: jest.fn() },
      refreshToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      verificationCode: {
        updateMany: jest.fn(),
        create: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn((cb: any) => cb(prisma)),
    };
    jwtService = { signAsync: jest.fn().mockResolvedValue('signed-access-jwt') };
    configService = {
      getOrThrow: jest.fn().mockReturnValue('test_secret_at_least_32_characters_long'),
      get: jest.fn().mockReturnValue('15m'),
    };
    delivery = {
      sendEmailOtp: jest.fn().mockResolvedValue({
        channel: 'EMAIL',
        delivered: true,
        provider: 'SMTP',
      }),
      sendSmsOtp: jest.fn().mockResolvedValue({
        channel: 'SMS',
        delivered: false,
        provider: 'UNCONFIGURED',
      }),
    };

    service = new AuthService(
      prisma as PrismaService,
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
      delivery as unknown as VerificationDeliveryService,
    );
  });

  it('registers customer, hashes password, and never returns passwordHash', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }: any) => {
      expect(data.passwordHash).not.toBe('StrongPass@123');
      expect(data.role).toBe(UserRole.CUSTOMER);
      return {
        id: 'cust-1',
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        role: data.role,
        isVerified: false,
        emailVerifiedAt: null,
        phoneVerifiedAt: null,
        createdAt: new Date(),
      };
    });

    const result = await service.registerCustomer({
      fullName: 'Aarav',
      email: 'aarav@example.com',
      password: 'StrongPass@123',
    });

    expect((result.user as any).passwordHash).toBeUndefined();
    expect(result.tokens.accessToken).toBe('signed-access-jwt');
    expect(prisma.customerProfile.create).toHaveBeenCalledTimes(1);
    expect(prisma.cart.create).toHaveBeenCalledTimes(1);
  });

  it('registers restaurant partner with PENDING approval (never auto-approved)', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: 'rp-user-1',
      fullName: 'Meera',
      email: 'meera@kitchen.com',
      phone: null,
      role: UserRole.RESTAURANT_PARTNER,
      isVerified: false,
      createdAt: new Date(),
    });
    prisma.restaurantPartner.create.mockImplementation(async ({ data }: any) => {
      expect(data.approvalStatus).toBe(ApprovalStatus.PENDING);
      return { id: 'rp-1', businessName: data.businessName, approvalStatus: data.approvalStatus };
    });

    const result = await service.registerRestaurantPartner({
      fullName: 'Meera',
      email: 'meera@kitchen.com',
      password: 'StrongPass@123',
      businessName: 'Meera Tiffin House',
    });

    expect(result.partner.approvalStatus).toBe(ApprovalStatus.PENDING);
  });

  it('registers delivery partner with PENDING approval and offline', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: 'dp-user-1',
      fullName: 'Rohan',
      email: null,
      phone: '+919876543210',
      role: UserRole.DELIVERY_PARTNER,
      isVerified: false,
      createdAt: new Date(),
    });
    prisma.deliveryPartner.create.mockImplementation(async ({ data }: any) => {
      expect(data.approvalStatus).toBe(ApprovalStatus.PENDING);
      expect(data.isOnline).toBe(false);
      return {
        id: 'dp-1',
        vehicleType: data.vehicleType,
        approvalStatus: data.approvalStatus,
        isOnline: data.isOnline,
      };
    });

    const result = await service.registerDeliveryPartner({
      fullName: 'Rohan',
      phone: '+919876543210',
      password: 'StrongPass@123',
      vehicleType: VehicleType.SCOOTER,
    });

    expect(result.deliveryPartner.approvalStatus).toBe(ApprovalStatus.PENDING);
    expect(result.deliveryPartner.isOnline).toBe(false);
  });

  it('rejects invalid password and increments failedLoginAttempts', async () => {
    const hash = await hashSecret('CorrectPass@123');
    prisma.user.findFirst.mockResolvedValue({
      id: 'u1',
      fullName: 'Aarav',
      email: 'aarav@example.com',
      phone: null,
      role: UserRole.CUSTOMER,
      isActive: true,
      failedLoginAttempts: 0,
      lockedUntil: null,
      passwordHash: hash,
    });

    await expect(
      service.login({ identifier: 'aarav@example.com', password: 'WrongPassword' }),
    ).rejects.toThrow(UnauthorizedException);

    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'u1' },
        data: expect.objectContaining({ failedLoginAttempts: 1 }),
      }),
    );
  });

  it('blocks non-admin from adminLogin endpoint', async () => {
    const hash = await hashSecret('CorrectPass@123');
    prisma.user.findFirst.mockResolvedValue({
      id: 'u1',
      role: UserRole.CUSTOMER,
      isActive: true,
      failedLoginAttempts: 0,
      lockedUntil: null,
      passwordHash: hash,
    });

    await expect(
      service.adminLogin({ identifier: 'aarav@example.com', password: 'CorrectPass@123' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('generates hashed OTP and verifies email successfully', async () => {
    prisma.user.findFirst.mockResolvedValue({
      id: 'u1',
      email: 'aarav@example.com',
      phone: null,
    });
    let capturedOtp = '';
    delivery.sendEmailOtp.mockImplementation(async (_email: string, otp: string) => {
      capturedOtp = otp;
      return { channel: 'EMAIL', delivered: true, provider: 'SMTP' };
    });

    await service.requestOtp({
      target: 'aarav@example.com',
      purpose: VerificationPurpose.EMAIL_VERIFICATION,
    });

    expect(capturedOtp).toMatch(/^\d{6}$/);
    const codeHash = prisma.verificationCode.create.mock.calls[0][0].data.codeHash;
    expect(codeHash).not.toBe(capturedOtp);

    prisma.verificationCode.findFirst.mockResolvedValue({
      id: 'vc1',
      userId: 'u1',
      target: 'aarav@example.com',
      purpose: VerificationPurpose.EMAIL_VERIFICATION,
      codeHash,
      attempts: 0,
      expiresAt: new Date(Date.now() + 60_000),
      consumedAt: null,
    });

    const verified = await service.verifyOtp({
      target: 'aarav@example.com',
      purpose: VerificationPurpose.EMAIL_VERIFICATION,
      code: capturedOtp,
    });

    expect(verified.verified).toBe(true);
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'u1' },
        data: expect.objectContaining({ isVerified: true }),
      }),
    );
  });

  it('rejects wrong OTP code', async () => {
    const codeHash = await hashSecret('654321');
    prisma.verificationCode.findFirst.mockResolvedValue({
      id: 'vc1',
      userId: 'u1',
      target: 'aarav@example.com',
      purpose: VerificationPurpose.EMAIL_VERIFICATION,
      codeHash,
      attempts: 0,
      expiresAt: new Date(Date.now() + 60_000),
      consumedAt: null,
    });

    await expect(
      service.verifyOtp({
        target: 'aarav@example.com',
        purpose: VerificationPurpose.EMAIL_VERIFICATION,
        code: '000000',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('resets password and revokes all refresh sessions', async () => {
    const codeHash = await hashSecret('112233');
    prisma.verificationCode.findFirst.mockResolvedValue({
      id: 'vc-reset',
      userId: 'u1',
      target: 'aarav@example.com',
      purpose: VerificationPurpose.PASSWORD_RESET,
      codeHash,
      attempts: 0,
      expiresAt: new Date(Date.now() + 60_000),
      consumedAt: null,
    });

    const result = await service.resetPassword({
      identifier: 'aarav@example.com',
      code: '112233',
      newPassword: 'BrandNewPassword@99',
    });

    expect(result.passwordReset).toBe(true);
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'u1', revokedAt: null },
      }),
    );
  });
});
