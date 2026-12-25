import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@biteroute/db';
import { Roles } from '../../common/decorators/roles.decorator';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('Coupons')
@ApiBearerAuth()
@Roles(UserRole.CUSTOMER)
@Controller('coupons')
export class CouponsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'List active coupons and promotional offers' })
  list(@Query('restaurantId') restaurantId?: string) {
    const now = new Date();
    return this.prisma.coupon.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        startsAt: { lte: now },
        endsAt: { gte: now },
        ...(restaurantId
          ? { OR: [{ restaurantId: null }, { restaurantId }] }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }
}
