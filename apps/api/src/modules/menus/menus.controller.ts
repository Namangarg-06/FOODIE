import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('Menus')
@Controller('menus')
export class MenusController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('restaurant/:restaurantId')
  @ApiOperation({ summary: 'Get menu categories, items & customization options for a restaurant' })
  getRestaurantMenu(@Param('restaurantId') restaurantId: string) {
    return this.prisma.foodCategory.findMany({
      where: { restaurantId, isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        menuItems: {
          where: { deletedAt: null, isRemovedByAdmin: false },
          orderBy: { sortOrder: 'asc' },
          include: {
            customizationGroups: {
              orderBy: { sortOrder: 'asc' },
              include: {
                options: { orderBy: { sortOrder: 'asc' } },
              },
            },
          },
        },
      },
    });
  }
}
