import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { UserRole } from '@biteroute/db';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import { ReviewsService } from './reviews.service';

class CreateReviewDto {
  @IsUUID()
  orderId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  restaurantRating!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  foodQualityRating?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  packagingRating?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  valueRating?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  deliveryRating?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  behaviourRating?: number;

  @IsOptional()
  @IsString()
  @MaxLength(800)
  comment?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photoUrls?: string[];
}

class EditReviewDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  restaurantRating?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  deliveryRating?: number;

  @IsOptional()
  @IsString()
  @MaxLength(800)
  comment?: string;
}

class PartnerReplyDto {
  @IsString()
  @MinLength(2)
  @MaxLength(600)
  reply!: string;
}

class ReportReviewDto {
  @IsString()
  @MinLength(4)
  @MaxLength(300)
  reason!: string;
}

class ModerateReviewDto {
  @IsBoolean()
  isVisible!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

@ApiTags('Reviews & Ratings')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Public()
  @Get('restaurant/:restaurantId')
  listByRestaurant(@Param('restaurantId') restaurantId: string) {
    return this.reviewsService.listByRestaurant(restaurantId);
  }

  @ApiBearerAuth()
  @Roles(UserRole.CUSTOMER)
  @Post()
  @ApiOperation({ summary: 'Submit restaurant & delivery rating for a DELIVERED order' })
  submit(@CurrentUser() user: AuthUser, @Body() dto: CreateReviewDto) {
    return this.reviewsService.submitReview(user.id, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.CUSTOMER)
  @Patch(':reviewId')
  edit(
    @CurrentUser() user: AuthUser,
    @Param('reviewId') reviewId: string,
    @Body() dto: EditReviewDto,
  ) {
    return this.reviewsService.editReview(user.id, reviewId, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.RESTAURANT_PARTNER)
  @Post(':reviewId/reply')
  reply(
    @CurrentUser() user: AuthUser,
    @Param('reviewId') reviewId: string,
    @Body() dto: PartnerReplyDto,
  ) {
    return this.reviewsService.partnerReply(user.id, reviewId, dto.reply);
  }

  @ApiBearerAuth()
  @Post(':reviewId/report')
  report(
    @CurrentUser() user: AuthUser,
    @Param('reviewId') reviewId: string,
    @Body() dto: ReportReviewDto,
  ) {
    return this.reviewsService.reportReview(user.id, reviewId, dto.reason);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('admin/reports')
  listReports() {
    return this.reviewsService.listReportedReviews();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Patch('admin/:reviewId/moderate')
  moderate(
    @CurrentUser() admin: AuthUser,
    @Param('reviewId') reviewId: string,
    @Body() dto: ModerateReviewDto,
  ) {
    return this.reviewsService.moderateReview(
      admin.id,
      reviewId,
      dto.isVisible,
      dto.reason,
    );
  }
}
