import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OrderStatus, UserRole } from '@biteroute/db';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import {
  AcceptOrderDto,
  CreateCategoryDto,
  CreateCustomizationGroupDto,
  CreateMealPlanDto,
  CreateMenuItemDto,
  CreateMessProviderDto,
  CreatePartnerOfferDto,
  CreateRestaurantDto,
  CreateSubscriptionPlanDto,
  RejectOrderDto,
  ReorderCategoriesDto,
  SubmitPartnerDocumentDto,
  ToggleOfferDto,
  UpdateBankDetailsDto,
  UpdateCategoryDto,
  UpdateMenuItemDto,
  UpdatePartnerOrderStatusDto,
  UpdatePartnerProfileDto,
  UpdateRestaurantDto,
  UpsertDailyMenuDto,
} from './dto/partner.dto';
import { PartnerService } from './partner.service';

@ApiTags('Restaurant Partner')
@ApiBearerAuth()
@Roles(UserRole.RESTAURANT_PARTNER)
@Controller('partner')
export class PartnerController {
  constructor(private readonly partnerService: PartnerService) {}

  // Profile, Bank & KYC Documents
  @Get('profile')
  @ApiOperation({ summary: 'Get own partner profile & approval status' })
  getProfile(@CurrentUser() user: AuthUser) {
    return this.partnerService.getProfile(user.id);
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Update business registration details' })
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdatePartnerProfileDto,
  ) {
    return this.partnerService.updateProfile(user.id, dto);
  }

  @Patch('profile/bank-details')
  @ApiOperation({ summary: 'Save bank & UPI payout details (account returned masked)' })
  updateBankDetails(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateBankDetailsDto,
  ) {
    return this.partnerService.updateBankDetails(user.id, dto);
  }

  @Post('documents')
  @ApiOperation({ summary: 'Submit KYC document for admin verification' })
  submitDocument(
    @CurrentUser() user: AuthUser,
    @Body() dto: SubmitPartnerDocumentDto,
  ) {
    return this.partnerService.submitDocument(user.id, dto);
  }

  @Get('documents')
  @ApiOperation({ summary: 'List own submitted KYC documents' })
  listDocuments(@CurrentUser() user: AuthUser) {
    return this.partnerService.listDocuments(user.id);
  }

  // Dashboard, Reports & Payouts
  @Get('dashboard')
  @ApiOperation({ summary: 'Partner dashboard KPIs (estimates separated from confirmed payouts)' })
  getDashboard(@CurrentUser() user: AuthUser) {
    return this.partnerService.getDashboard(user.id);
  }

  @Get('reports/sales')
  @ApiOperation({ summary: 'Sales & commission breakdown report (daily|weekly|monthly)' })
  getSalesReport(
    @CurrentUser() user: AuthUser,
    @Query('range') range: 'daily' | 'weekly' | 'monthly' = 'weekly',
  ) {
    return this.partnerService.getSalesReport(user.id, range);
  }

  @Get('payouts')
  @ApiOperation({ summary: 'Confirmed settlement history & payout statuses' })
  listPayouts(@CurrentUser() user: AuthUser) {
    return this.partnerService.listPayoutSettlements(user.id);
  }

  // Restaurants
  @Get('restaurants')
  @ApiOperation({ summary: 'List own restaurants & branches' })
  listRestaurants(@CurrentUser() user: AuthUser) {
    return this.partnerService.listRestaurants(user.id);
  }

  @Post('restaurants')
  @ApiOperation({ summary: 'Register a new restaurant/cafe/hotel/cloud/home kitchen (PENDING approval)' })
  createRestaurant(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateRestaurantDto,
  ) {
    return this.partnerService.createRestaurant(user.id, dto);
  }

  @Patch('restaurants/:restaurantId')
  @ApiOperation({ summary: 'Edit restaurant profile, timings, temp closure & delivery settings' })
  updateRestaurant(
    @CurrentUser() user: AuthUser,
    @Param('restaurantId') restaurantId: string,
    @Body() dto: UpdateRestaurantDto,
  ) {
    return this.partnerService.updateRestaurant(user.id, restaurantId, dto);
  }

  // Orders
  @Get('orders')
  @ApiOperation({ summary: 'List incoming & historical orders for own businesses' })
  listOrders(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: OrderStatus,
  ) {
    return this.partnerService.listOrders(user.id, status);
  }

  @Patch('orders/:orderId/accept')
  @ApiOperation({ summary: 'Accept a PLACED order with prep time' })
  acceptOrder(
    @CurrentUser() user: AuthUser,
    @Param('orderId') orderId: string,
    @Body() dto: AcceptOrderDto,
  ) {
    return this.partnerService.acceptOrder(user.id, orderId, dto);
  }

  @Patch('orders/:orderId/reject')
  @ApiOperation({ summary: 'Reject a PLACED order with reason' })
  rejectOrder(
    @CurrentUser() user: AuthUser,
    @Param('orderId') orderId: string,
    @Body() dto: RejectOrderDto,
  ) {
    return this.partnerService.rejectOrder(user.id, orderId, dto);
  }

  @Patch('orders/:orderId/status')
  @ApiOperation({ summary: 'Advance order state (ACCEPTED -> PREPARING -> READY_FOR_PICKUP -> PICKED_UP)' })
  advanceOrderStatus(
    @CurrentUser() user: AuthUser,
    @Param('orderId') orderId: string,
    @Body() dto: UpdatePartnerOrderStatusDto,
  ) {
    return this.partnerService.advanceOrderStatus(user.id, orderId, dto.status);
  }

  // Menus & Categories
  @Get('restaurants/:restaurantId/categories')
  @ApiOperation({ summary: 'List menu categories & items for an owned restaurant' })
  listCategories(
    @CurrentUser() user: AuthUser,
    @Param('restaurantId') restaurantId: string,
  ) {
    return this.partnerService.listCategories(user.id, restaurantId);
  }

  @Post('restaurants/:restaurantId/categories')
  @ApiOperation({ summary: 'Add a menu category' })
  createCategory(
    @CurrentUser() user: AuthUser,
    @Param('restaurantId') restaurantId: string,
    @Body() dto: CreateCategoryDto,
  ) {
    return this.partnerService.createCategory(user.id, restaurantId, dto);
  }

  @Post('restaurants/:restaurantId/items')
  @ApiOperation({ summary: 'Add a food item to menu' })
  createMenuItem(
    @CurrentUser() user: AuthUser,
    @Param('restaurantId') restaurantId: string,
    @Body() dto: CreateMenuItemDto,
  ) {
    return this.partnerService.createMenuItem(user.id, restaurantId, dto);
  }

  @Patch('items/:itemId')
  @ApiOperation({ summary: 'Edit food item or toggle availability/recommended' })
  updateMenuItem(
    @CurrentUser() user: AuthUser,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateMenuItemDto,
  ) {
    return this.partnerService.updateMenuItem(user.id, itemId, dto);
  }

  @Delete('items/:itemId')
  @ApiOperation({ summary: 'Soft-delete a food item' })
  deleteMenuItem(
    @CurrentUser() user: AuthUser,
    @Param('itemId') itemId: string,
  ) {
    return this.partnerService.deleteMenuItem(user.id, itemId);
  }

  @Patch('categories/:categoryId')
  @ApiOperation({ summary: 'Edit or toggle active status of a menu category' })
  updateCategory(
    @CurrentUser() user: AuthUser,
    @Param('categoryId') categoryId: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.partnerService.updateCategory(user.id, categoryId, dto);
  }

  @Delete('categories/:categoryId')
  @ApiOperation({ summary: 'Delete an empty menu category' })
  deleteCategory(
    @CurrentUser() user: AuthUser,
    @Param('categoryId') categoryId: string,
  ) {
    return this.partnerService.deleteCategory(user.id, categoryId);
  }

  @Patch('restaurants/:restaurantId/categories/reorder')
  @ApiOperation({ summary: 'Reorder menu categories' })
  reorderCategories(
    @CurrentUser() user: AuthUser,
    @Param('restaurantId') restaurantId: string,
    @Body() dto: ReorderCategoriesDto,
  ) {
    return this.partnerService.reorderCategories(
      user.id,
      restaurantId,
      dto.orderedCategoryIds,
    );
  }

  @Post('items/:itemId/customizations')
  @ApiOperation({ summary: 'Add customization group & options (size, add-ons, spice, cheese)' })
  addCustomizationGroup(
    @CurrentUser() user: AuthUser,
    @Param('itemId') itemId: string,
    @Body() dto: CreateCustomizationGroupDto,
  ) {
    return this.partnerService.addCustomizationGroup(user.id, itemId, dto);
  }

  @Get('restaurants/:restaurantId/verification-history')
  @ApiOperation({ summary: 'View admin verification history for owned restaurant' })
  getVerificationHistory(
    @CurrentUser() user: AuthUser,
    @Param('restaurantId') restaurantId: string,
  ) {
    return this.partnerService.getVerificationHistory(user.id, restaurantId);
  }

  // Offers & Discounts
  @Get('offers')
  @ApiOperation({ summary: 'List partner-scoped offers & coupons' })
  listOffers(@CurrentUser() user: AuthUser) {
    return this.partnerService.listOffers(user.id);
  }

  @Post('offers')
  @ApiOperation({ summary: 'Create a coupon/offer for an owned restaurant' })
  createOffer(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreatePartnerOfferDto,
  ) {
    return this.partnerService.createOffer(user.id, dto);
  }

  @Patch('offers/:couponId')
  @ApiOperation({ summary: 'Activate or deactivate an owned offer' })
  toggleOffer(
    @CurrentUser() user: AuthUser,
    @Param('couponId') couponId: string,
    @Body() dto: ToggleOfferDto,
  ) {
    return this.partnerService.toggleOffer(user.id, couponId, dto.isActive);
  }

  // Mess & Tiffin Management
  @Get('mess-providers')
  @ApiOperation({ summary: 'List owned mess & tiffin providers with plans' })
  listMessProviders(@CurrentUser() user: AuthUser) {
    return this.partnerService.listMessProviders(user.id);
  }

  @Post('mess-providers')
  @ApiOperation({ summary: 'Register a new mess/tiffin service (PENDING approval)' })
  createMessProvider(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateMessProviderDto,
  ) {
    return this.partnerService.createMessProvider(user.id, dto);
  }

  @Post('mess-providers/:providerId/meal-plans')
  @ApiOperation({ summary: 'Create daily meal plan (Breakfast/Lunch/Dinner)' })
  createMealPlan(
    @CurrentUser() user: AuthUser,
    @Param('providerId') providerId: string,
    @Body() dto: CreateMealPlanDto,
  ) {
    return this.partnerService.createMealPlan(user.id, providerId, dto);
  }

  @Post('mess-providers/:providerId/subscription-plans')
  @ApiOperation({ summary: 'Create weekly/monthly subscription plan' })
  createSubscriptionPlan(
    @CurrentUser() user: AuthUser,
    @Param('providerId') providerId: string,
    @Body() dto: CreateSubscriptionPlanDto,
  ) {
    return this.partnerService.createSubscriptionPlan(user.id, providerId, dto);
  }

  @Post('mess-providers/:providerId/daily-menus')
  @ApiOperation({ summary: 'Publish or update daily subscription menu' })
  upsertDailyMenu(
    @CurrentUser() user: AuthUser,
    @Param('providerId') providerId: string,
    @Body() dto: UpsertDailyMenuDto,
  ) {
    return this.partnerService.upsertDailyMenu(user.id, providerId, dto);
  }

  @Get('mess-providers/:providerId/daily-menus')
  @ApiOperation({ summary: 'List daily menus for an owned mess/tiffin provider' })
  listDailyMenus(
    @CurrentUser() user: AuthUser,
    @Param('providerId') providerId: string,
  ) {
    return this.partnerService.listDailyMenus(user.id, providerId);
  }
}
