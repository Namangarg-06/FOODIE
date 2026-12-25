import { ConflictException, UnprocessableEntityException } from '@nestjs/common';
import { CartService } from './cart.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('CartService (single-restaurant guard, closure & pricing)', () => {
  let service: CartService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      menuItem: { findFirst: jest.fn() },
      cart: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
      cartItem: { create: jest.fn(), deleteMany: jest.fn() },
      platformSetting: { findUnique: jest.fn().mockResolvedValue(null) },
      $transaction: jest.fn((cb: any) => cb(prisma)),
    };
    service = new CartService(prisma as PrismaService);
  });

  it('blocks adding item from a temporarily closed restaurant', async () => {
    prisma.menuItem.findFirst.mockResolvedValue({
      id: 'item-1',
      restaurantId: 'r1',
      isAvailable: true,
      restaurant: {
        approvalStatus: 'APPROVED',
        isActive: true,
        isTemporarilyClosed: true,
      },
      customizationGroups: [],
    });

    await expect(service.addItem('u1', 'item-1', 1)).rejects.toThrow(
      UnprocessableEntityException,
    );
  });

  it('throws 409 Conflict when adding item from a different restaurant without replaceCart=true', async () => {
    prisma.menuItem.findFirst.mockResolvedValue({
      id: 'item-2',
      restaurantId: 'rest-B',
      isAvailable: true,
      restaurant: {
        approvalStatus: 'APPROVED',
        isActive: true,
        isTemporarilyClosed: false,
      },
      customizationGroups: [],
    });
    prisma.cart.findUnique.mockResolvedValue({
      id: 'cart-1',
      userId: 'u1',
      restaurantId: 'rest-A',
    });

    await expect(service.addItem('u1', 'item-2', 1, [], undefined, false)).rejects.toThrow(
      ConflictException,
    );
  });
});
