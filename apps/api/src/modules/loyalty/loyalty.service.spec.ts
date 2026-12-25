import { BadRequestException, ConflictException } from '@nestjs/common';
import { RewardCategory } from '@biteroute/db';
import { LoyaltyService } from './loyalty.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('LoyaltyService (referrals & idempotent reward ledger)', () => {
  let service: LoyaltyService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      referralCode: { findUnique: jest.fn(), create: jest.fn() },
      referral: { findUnique: jest.fn(), create: jest.fn() },
      rewardWallet: { upsert: jest.fn(), update: jest.fn() },
      rewardTransaction: { findUnique: jest.fn(), create: jest.fn() },
      $transaction: jest.fn((cb: any) => cb(prisma)),
    };
    service = new LoyaltyService(prisma as PrismaService);
  });

  it('blocks self-referral attempts', async () => {
    prisma.referralCode.findUnique.mockResolvedValue({ userId: 'u1', code: 'BR123456' });
    await expect(service.applyReferralCode('u1', 'BR123456')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('blocks duplicate referral application', async () => {
    prisma.referralCode.findUnique.mockResolvedValue({ userId: 'u-referrer', code: 'BR123456' });
    prisma.referral.findUnique.mockResolvedValue({ id: 'existing-ref' });
    await expect(service.applyReferralCode('u-referee', 'BR123456')).rejects.toThrow(
      ConflictException,
    );
  });

  it('prevents duplicate reward credit using idempotencyKey', async () => {
    prisma.rewardTransaction.findUnique.mockResolvedValue({ id: 'tx-already' });
    const res = await service.creditRewardIdempotent({
      userId: 'u1',
      amount: 50,
      category: RewardCategory.REFERRAL_BONUS,
      idempotencyKey: 'ref-reward-1',
      description: 'Referral bonus',
    });
    expect(res.duplicate).toBe(true);
    expect(prisma.rewardWallet.update).not.toHaveBeenCalled();
  });
});
