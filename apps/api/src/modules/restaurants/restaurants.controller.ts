import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApprovalStatus, Prisma, RestaurantType } from '@biteroute/db';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('Restaurants')
@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('search-foods')
  @ApiOperation({ summary: 'Search menu items across approved restaurants' })
  searchFoods(
    @Query('q') query?: string,
    @Query('pureVeg') pureVeg?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '40',
  ) {
    const trimmed = query?.trim();
    const take = Math.min(Math.max(Number(limit) || 40, 1), 60);
    const skip = (Math.max(Number(page) || 1, 1) - 1) * take;
    return this.prisma.menuItem.findMany({
      where: {
        deletedAt: null,
        isAvailable: true,
        isRemovedByAdmin: false,
        restaurant: {
          approvalStatus: ApprovalStatus.APPROVED,
          isActive: true,
          deletedAt: null,
        },
        ...(pureVeg === 'true' ? { foodType: 'VEG' } : {}),
        ...(trimmed
          ? {
              OR: [
                { name: { contains: trimmed, mode: 'insensitive' } },
                { description: { contains: trimmed, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
            avgRating: true,
            prepTimeMins: true,
            logoUrl: true,
          },
        },
      },
      skip,
      take,
    });
  }

  @Public()
  @Get()
  @ApiOperation({
    summary: 'List/search/filter approved restaurants, cafes, hotels & cloud kitchens',
  })
  list(
    @Query('city') city?: string,
    @Query('search') search?: string,
    @Query('cuisine') cuisine?: string,
    @Query('type') type?: RestaurantType,
    @Query('pureVeg') pureVeg?: string,
    @Query('minRating') minRating?: string,
    @Query('maxPrepTime') maxPrepTime?: string,
    @Query('isOpen') isOpen?: string,
    @Query('sort') sort?: 'rating' | 'prepTime' | 'popular',
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    const trimmedSearch = search?.trim();
    const minRatingNum = minRating ? Number(minRating) : undefined;
    const maxPrepNum = maxPrepTime ? Number(maxPrepTime) : undefined;
    const take = Math.min(Math.max(Number(limit) || 20, 1), 50);
    const skip = (Math.max(Number(page) || 1, 1) - 1) * take;

    let orderBy: Prisma.RestaurantOrderByWithRelationInput = { avgRating: 'desc' };
    if (sort === 'prepTime') orderBy = { prepTimeMins: 'asc' };
    if (sort === 'popular') orderBy = { ratingCount: 'desc' };

    return this.prisma.restaurant.findMany({
      where: {
        approvalStatus: ApprovalStatus.APPROVED,
        isActive: true,
        deletedAt: null,
        ...(type ? { restaurantType: type } : {}),
        ...(cuisine ? { cuisines: { has: cuisine } } : {}),
        ...(pureVeg === 'true' ? { isPureVeg: true } : {}),
        ...(minRatingNum && !Number.isNaN(minRatingNum)
          ? { avgRating: { gte: minRatingNum } }
          : {}),
        ...(maxPrepNum && !Number.isNaN(maxPrepNum)
          ? { prepTimeMins: { lte: maxPrepNum } }
          : {}),
        ...(trimmedSearch
          ? {
              OR: [
                { name: { contains: trimmedSearch, mode: 'insensitive' } },
                { description: { contains: trimmedSearch, mode: 'insensitive' } },
                {
                  menuItems: {
                    some: {
                      deletedAt: null,
                      isRemovedByAdmin: false,
                      name: { contains: trimmedSearch, mode: 'insensitive' },
                    },
                  },
                },
              ],
            }
          : {}),
        ...(city || isOpen === 'true'
          ? {
              branches: {
                some: {
                  ...(city ? { city: { equals: city, mode: 'insensitive' } } : {}),
                  ...(isOpen === 'true' ? { isOpen: true } : {}),
                },
              },
            }
          : {}),
      },
      include: {
        branches: {
          where: { isPrimary: true },
          select: {
            id: true,
            branchName: true,
            city: true,
            latitude: true,
            longitude: true,
            deliveryRadiusKm: true,
            isOpen: true,
          },
        },
      },
      orderBy,
      skip,
      take,
    });
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get restaurant details and branches' })
  async findOne(@Param('id') id: string) {
    const restaurant = await this.prisma.restaurant.findFirst({
      where: {
        id,
        approvalStatus: ApprovalStatus.APPROVED,
        isActive: true,
        deletedAt: null,
      },
      include: { branches: true },
    });
    if (!restaurant) {
      throw new NotFoundException('Restaurant not found.');
    }
    return restaurant;
  }
}
