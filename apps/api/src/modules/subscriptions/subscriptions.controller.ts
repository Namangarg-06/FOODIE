import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@biteroute/db';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import {
  ApproveSubscriptionPlanDto,
  CreateSubscriptionDto,
  DeclareHolidayDto,
  PauseSubscriptionDto,
  SkipMealDto,
} from './dto/subscriptions.dto';
import { SubscriptionsService } from './subscriptions.service';

@ApiTags('Subscriptions (Mess & Tiffin)')
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Public()
  @Get('providers')
  @ApiOperation({ summary: 'Browse approved mess & tiffin providers and plans' })
  listProviders(
    @Query('city') city?: string,
    @Query('pureVeg') pureVeg?: string,
    @Query('durationType') durationType?: string,
  ) {
    return this.subscriptionsService.listProviders({
      city,
      pureVeg: pureVeg === 'true',
      durationType,
    });
  }

  @Public()
  @Get('providers/:providerId/daily-menus')
  @ApiOperation({ summary: 'List published daily menus for a provider' })
  listDailyMenus(@Param('providerId') providerId: string) {
    return this.subscriptionsService.listDailyMenus(providerId);
  }

  @ApiBearerAuth()
  @Roles(UserRole.CUSTOMER)
  @Post()
  @ApiOperation({ summary: 'Create meal subscription (PENDING_PAYMENT until verified)' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateSubscriptionDto) {
    return this.subscriptionsService.createSubscription(user.id, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post(':id/activate')
  @ApiOperation({ summary: 'Activate subscription ONLY after verified CAPTURED payment' })
  activate(@Param('id') id: string) {
    return this.subscriptionsService.activateAfterVerifiedPayment(id);
  }

  @ApiBearerAuth()
  @Roles(UserRole.CUSTOMER)
  @Get('my')
  listMine(@CurrentUser() user: AuthUser) {
    return this.subscriptionsService.listMySubscriptions(user.id);
  }

  @ApiBearerAuth()
  @Roles(UserRole.CUSTOMER)
  @Get(':id/schedule')
  getSchedule(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.subscriptionsService.getSchedule(user.id, id);
  }

  @ApiBearerAuth()
  @Roles(UserRole.CUSTOMER)
  @Post(':id/meals/:mealId/skip')
  skipMeal(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('mealId') mealId: string,
    @Body() dto: SkipMealDto,
  ) {
    return this.subscriptionsService.skipMeal(user.id, id, mealId, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.CUSTOMER)
  @Post(':id/pause')
  pause(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: PauseSubscriptionDto,
  ) {
    return this.subscriptionsService.pauseSubscription(user.id, id, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.CUSTOMER)
  @Post(':id/resume')
  resume(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.subscriptionsService.resumeSubscription(user.id, id);
  }

  @ApiBearerAuth()
  @Roles(UserRole.RESTAURANT_PARTNER)
  @Get('partner/dashboard/:providerId')
  getProviderDashboard(
    @CurrentUser() user: AuthUser,
    @Param('providerId') providerId: string,
  ) {
    return this.subscriptionsService.getProviderDashboard(user.id, providerId);
  }

  @ApiBearerAuth()
  @Roles(UserRole.RESTAURANT_PARTNER)
  @Post('partner/:providerId/holidays')
  declareHoliday(
    @CurrentUser() user: AuthUser,
    @Param('providerId') providerId: string,
    @Body() dto: DeclareHolidayDto,
  ) {
    return this.subscriptionsService.declareHoliday(user.id, providerId, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.RESTAURANT_PARTNER)
  @Post('partner/:providerId/generate-daily-orders')
  generateDailyOrders(
    @CurrentUser() user: AuthUser,
    @Param('providerId') providerId: string,
  ) {
    return this.subscriptionsService.generateDailyMealTasks(user.id, providerId);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Patch('admin/plans/:planId/approval')
  approvePlan(
    @CurrentUser() admin: AuthUser,
    @Param('planId') planId: string,
    @Body() dto: ApproveSubscriptionPlanDto,
  ) {
    return this.subscriptionsService.approvePlan(admin.id, planId, dto.status);
  }
}
