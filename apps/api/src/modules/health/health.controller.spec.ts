import { Test, TestingModule } from '@nestjs/testing';
import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from './health.controller';
import { PrismaService } from '../../prisma/prisma.service';

describe('HealthController', () => {
  let controller: HealthController;
  let prisma: { isDatabaseHealthy: jest.Mock };

  beforeEach(async () => {
    prisma = { isDatabaseHealthy: jest.fn() };
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: prisma }],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('returns ok on liveness check', () => {
    const result = controller.checkLiveness();
    expect(result.status).toBe('ok');
    expect(result.service).toBe('biteroute-api');
  });

  it('returns ok when database is reachable', async () => {
    prisma.isDatabaseHealthy.mockResolvedValue(true);
    const result = await controller.checkReadiness();
    expect(result.status).toBe('ok');
    expect(result.checks.database).toBe('up');
  });

  it('throws 503 when database is unreachable', async () => {
    prisma.isDatabaseHealthy.mockResolvedValue(false);
    await expect(controller.checkReadiness()).rejects.toThrow(
      ServiceUnavailableException,
    );
  });
});
