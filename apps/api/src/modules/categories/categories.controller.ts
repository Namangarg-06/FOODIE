import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { UserRole } from '@biteroute/db';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PrismaService } from '../../prisma/prisma.service';

class CreateGlobalCategoryDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  slug?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

class UpdateGlobalCategoryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

function toSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

@ApiTags('Categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List global or restaurant-specific food categories' })
  list(
    @Query('restaurantId') restaurantId?: string,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.prisma.foodCategory.findMany({
      where: {
        ...(includeInactive === 'true' ? {} : { isActive: true }),
        restaurantId: restaurantId ?? null,
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Admin: create a global food/restaurant category' })
  async create(@Body() dto: CreateGlobalCategoryDto) {
    const slug = toSlug(dto.slug || dto.name);
    const existing = await this.prisma.foodCategory.findFirst({
      where: { restaurantId: null, slug },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(`Category with slug "${slug}" already exists.`);
    }

    return this.prisma.foodCategory.create({
      data: {
        restaurantId: null,
        name: dto.name.trim(),
        slug,
        description: dto.description?.trim(),
        imageUrl: dto.imageUrl?.trim(),
        sortOrder: dto.sortOrder ?? 0,
        isActive: true,
      },
    });
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Admin: update a global category' })
  async update(@Param('id') id: string, @Body() dto: UpdateGlobalCategoryDto) {
    const existing = await this.prisma.foodCategory.findFirst({
      where: { id, restaurantId: null },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Global category not found.');

    return this.prisma.foodCategory.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.imageUrl !== undefined ? { imageUrl: dto.imageUrl } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Delete(':id')
  @ApiOperation({ summary: 'Admin: deactivate a global category safely' })
  async deactivate(@Param('id') id: string) {
    const existing = await this.prisma.foodCategory.findFirst({
      where: { id, restaurantId: null },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Global category not found.');

    await this.prisma.foodCategory.update({
      where: { id },
      data: { isActive: false },
    });
    return { deactivated: true, id };
  }
}
