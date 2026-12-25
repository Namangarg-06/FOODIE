import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'API liveness check' })
  checkLiveness() {
    return {
      status: 'ok',
      service: 'biteroute-api',
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Get('ready')
  @ApiOperation({ summary: 'Readiness check including PostgreSQL connectivity' })
  async checkReadiness() {
    const databaseUp = await this.prisma.isDatabaseHealthy();
    const payload = {
      status: databaseUp ? 'ok' : 'degraded',
      service: 'biteroute-api',
      timestamp: new Date().toISOString(),
      checks: {
        database: databaseUp ? 'up' : 'down',
      },
    };

    if (!databaseUp) {
      throw new ServiceUnavailableException(payload);
    }

    return payload;
  }
}
