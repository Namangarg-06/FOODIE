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
import { OrderStatus, UserRole } from '@biteroute/db';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import { AdminService } from './admin.service';
import {
  CreateAdminCouponDto,
  CreateBannerDto,
  ModerateMenuItemDto,
  ReviewDocumentDto,
  ToggleUserStatusDto,
  UpdateApprovalDto,
  UpdateCommissionDto,
  UpdateCouponActiveDto,
  UpdateTicketDto,
  UpsertSettingDto,
} from './dto/admin.dto';

@ApiTags('Admin')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Overview KPIs & separated GOV vs Platform Revenue' })
  getDashboard() {
    return this.adminService.getDashboard();
  }

  @Get('customers')
  @ApiOperation({ summary: 'List/search customers' })
  listCustomers(@Query('search') search?: string) {
    return this.adminService.listCustomers(search);
  }

  @Patch('users/:userId/status')
  @ApiOperation({ summary: 'Suspend or reactivate user account (audited)' })
  setUserStatus(
    @CurrentUser() admin: AuthUser,
    @Param('userId') userId: string,
    @Body() dto: ToggleUserStatusDto,
  ) {
    return this.adminService.setUserActive(admin.id, userId, dto.isActive);
  }

  @Get('restaurants')
  listRestaurants() {
    return this.adminService.listRestaurants();
  }

  @Patch('restaurants/:restaurantId/approval')
  updateRestaurantApproval(
    @CurrentUser() admin: AuthUser,
    @Param('restaurantId') restaurantId: string,
    @Body() dto: UpdateApprovalDto,
  ) {
    return this.adminService.updateRestaurantApproval(admin.id, restaurantId, dto);
  }

  @Get('restaurants/:restaurantId/menu')
  getRestaurantMenu(@Param('restaurantId') restaurantId: string) {
    return this.adminService.getRestaurantMenu(restaurantId);
  }

  @Patch('menu-items/:itemId/moderate')
  moderateMenuItem(
    @CurrentUser() admin: AuthUser,
    @Param('itemId') itemId: string,
    @Body() dto: ModerateMenuItemDto,
  ) {
    return this.adminService.moderateMenuItem(
      admin.id,
      itemId,
      dto.remove,
      dto.reason,
    );
  }

  @Patch('restaurants/:restaurantId/commission')
  updateCommission(
    @CurrentUser() admin: AuthUser,
    @Param('restaurantId') restaurantId: string,
    @Body() dto: UpdateCommissionDto,
  ) {
    return this.adminService.updateRestaurantCommission(
      admin.id,
      restaurantId,
      dto.commissionPercent,
    );
  }

  @Get('partners/pending')
  listPendingPartners() {
    return this.adminService.listPendingPartners();
  }

  @Patch('partners/:partnerId/approval')
  updatePartnerApproval(
    @CurrentUser() admin: AuthUser,
    @Param('partnerId') partnerId: string,
    @Body() dto: UpdateApprovalDto,
  ) {
    return this.adminService.updatePartnerApproval(admin.id, partnerId, dto);
  }

  @Get('delivery-partners')
  listDeliveryPartners() {
    return this.adminService.listAllDeliveryPartners();
  }

  @Get('delivery-partners/pending')
  listPendingDeliveryPartners() {
    return this.adminService.listPendingDeliveryPartners();
  }

  @Patch('delivery-partners/:partnerId/approval')
  updateDeliveryPartnerApproval(
    @CurrentUser() admin: AuthUser,
    @Param('partnerId') partnerId: string,
    @Body() dto: UpdateApprovalDto,
  ) {
    return this.adminService.updateDeliveryPartnerApproval(
      admin.id,
      partnerId,
      dto,
    );
  }

  @Patch('documents/:documentId/review')
  reviewDocument(
    @CurrentUser() admin: AuthUser,
    @Param('documentId') documentId: string,
    @Body() dto: ReviewDocumentDto,
  ) {
    return this.adminService.reviewDocument(admin.id, documentId, dto);
  }

  @Get('orders')
  listOrders(@Query('status') status?: OrderStatus) {
    return this.adminService.listOrders(status);
  }

  @Get('payments')
  listPayments() {
    return this.adminService.listPayments();
  }

  @Get('subscriptions')
  listSubscriptions() {
    return this.adminService.listSubscriptionsOverview();
  }

  @Patch('mess-providers/:providerId/approval')
  updateMessApproval(
    @CurrentUser() admin: AuthUser,
    @Param('providerId') providerId: string,
    @Body() dto: UpdateApprovalDto,
  ) {
    return this.adminService.updateMessApproval(admin.id, providerId, dto);
  }

  @Get('coupons')
  listCoupons() {
    return this.adminService.listCoupons();
  }

  @Post('coupons')
  createCoupon(
    @CurrentUser() admin: AuthUser,
    @Body() dto: CreateAdminCouponDto,
  ) {
    return this.adminService.createCoupon(admin.id, dto);
  }

  @Patch('coupons/:couponId')
  toggleCoupon(
    @CurrentUser() admin: AuthUser,
    @Param('couponId') couponId: string,
    @Body() dto: UpdateCouponActiveDto,
  ) {
    return this.adminService.toggleCoupon(admin.id, couponId, dto.isActive);
  }

  @Get('banners')
  listBanners() {
    return this.adminService.listBanners();
  }

  @Post('banners')
  createBanner(@CurrentUser() admin: AuthUser, @Body() dto: CreateBannerDto) {
    return this.adminService.createBanner(admin.id, dto);
  }

  @Get('tickets')
  listTickets() {
    return this.adminService.listTickets();
  }

  @Patch('tickets/:ticketId')
  updateTicket(
    @CurrentUser() admin: AuthUser,
    @Param('ticketId') ticketId: string,
    @Body() dto: UpdateTicketDto,
  ) {
    return this.adminService.updateTicket(admin.id, ticketId, dto);
  }

  @Get('settings')
  listSettings() {
    return this.adminService.listSettings();
  }

  @Patch('settings/:key')
  upsertSetting(
    @CurrentUser() admin: AuthUser,
    @Param('key') key: string,
    @Body() dto: UpsertSettingDto,
  ) {
    return this.adminService.upsertSetting(
      admin.id,
      key,
      dto.value,
      dto.description,
    );
  }

  @Get('audit-logs')
  listAuditLogs() {
    return this.adminService.listAuditLogs();
  }
}
