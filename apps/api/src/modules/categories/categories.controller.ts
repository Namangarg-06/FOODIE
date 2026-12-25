import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('Categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List global or restaurant-specific food categories' })
  list(@Query('restaurantId') restaurantId?: string) {
    return this.prisma.foodCategory.findMany({
      where: {
        isActive: true,
        restaurantId: restaurantId ?? null,
      },
      orderBy: { sortOrder: 'asc' },
    });
  }
}
