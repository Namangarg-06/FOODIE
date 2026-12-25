import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@biteroute/db';
import { RolesGuard } from './roles.guard';

function mockContext(role?: UserRole): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ user: role ? { id: 'u1', role } : undefined }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard (RBAC matrix)', () => {
  let reflector: { getAllAndOverride: jest.Mock };
  let guard: RolesGuard;

  beforeEach(() => {
    reflector = { getAllAndOverride: jest.fn() };
    guard = new RolesGuard(reflector as unknown as Reflector);
  });

  it('allows access when no roles are required', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    expect(guard.canActivate(mockContext(UserRole.CUSTOMER))).toBe(true);
  });

  it('blocks CUSTOMER from RESTAURANT_PARTNER endpoints', () => {
    reflector.getAllAndOverride.mockReturnValue([UserRole.RESTAURANT_PARTNER]);
    expect(() => guard.canActivate(mockContext(UserRole.CUSTOMER))).toThrow(
      ForbiddenException,
    );
  });

  it('blocks CUSTOMER from DELIVERY_PARTNER endpoints', () => {
    reflector.getAllAndOverride.mockReturnValue([UserRole.DELIVERY_PARTNER]);
    expect(() => guard.canActivate(mockContext(UserRole.CUSTOMER))).toThrow(
      ForbiddenException,
    );
  });

  it('blocks CUSTOMER, RESTAURANT_PARTNER, and DELIVERY_PARTNER from ADMIN endpoints', () => {
    reflector.getAllAndOverride.mockReturnValue([UserRole.ADMIN]);
    expect(() => guard.canActivate(mockContext(UserRole.CUSTOMER))).toThrow(
      ForbiddenException,
    );
    expect(() =>
      guard.canActivate(mockContext(UserRole.RESTAURANT_PARTNER)),
    ).toThrow(ForbiddenException);
    expect(() =>
      guard.canActivate(mockContext(UserRole.DELIVERY_PARTNER)),
    ).toThrow(ForbiddenException);
  });

  it('allows ADMIN on ADMIN endpoints', () => {
    reflector.getAllAndOverride.mockReturnValue([UserRole.ADMIN]);
    expect(guard.canActivate(mockContext(UserRole.ADMIN))).toBe(true);
  });
});
