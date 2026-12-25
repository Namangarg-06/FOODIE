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
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import {
  AvailabilityDto,
  CompleteDeliveryDto,
  ConfirmPickupDto,
  ReportFailedDeliveryDto,
  SubmitDeliveryDocumentDto,
  UpdateDeliveryProfileDto,
  UpdateLocationConsentDto,
  UpdateRiderBankDetailsDto,
  UpdateRiderLocationDto,
} from './dto/delivery.dto';
import { DeliveryService } from './delivery.service';

@ApiTags('Delivery')
@ApiBearerAuth()
@Roles(UserRole.DELIVERY_PARTNER)
@Controller('delivery')
export class DeliveryController {
  constructor(private readonly deliveryService: DeliveryService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Get own delivery partner profile (bank account masked)' })
  getProfile(@CurrentUser() user: AuthUser) {
    return this.deliveryService.getProfile(user.id);
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Update own vehicle, license & photo' })
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateDeliveryProfileDto,
  ) {
    return this.deliveryService.updateProfile(user.id, dto);
  }

  @Patch('profile/bank-details')
  @ApiOperation({ summary: 'Save rider bank/UPI payout details (returned masked)' })
  updateBankDetails(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateRiderBankDetailsDto,
  ) {
    return this.deliveryService.updateBankDetails(user.id, dto);
  }

  @Patch('location-consent')
  @ApiOperation({ summary: 'Grant or revoke live location sharing consent' })
  updateLocationConsent(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateLocationConsentDto,
  ) {
    return this.deliveryService.updateLocationConsent(
      user.id,
      dto.locationConsentGranted,
    );
  }

  @Post('documents')
  @ApiOperation({ summary: 'Submit KYC document for admin review' })
  submitDocument(
    @CurrentUser() user: AuthUser,
    @Body() dto: SubmitDeliveryDocumentDto,
  ) {
    return this.deliveryService.submitDocument(user.id, dto);
  }

  @Get('documents')
  @ApiOperation({ summary: 'List own KYC documents & statuses' })
  listDocuments(@CurrentUser() user: AuthUser) {
    return this.deliveryService.listDocuments(user.id);
  }

  @Patch('availability')
  @ApiOperation({ summary: 'Toggle online/offline (requires approval & location consent)' })
  toggleAvailability(
    @CurrentUser() user: AuthUser,
    @Body() dto: AvailabilityDto,
  ) {
    return this.deliveryService.toggleAvailability(user.id, dto.isOnline);
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Rider dashboard metrics & active delivery' })
  getDashboard(@CurrentUser() user: AuthUser) {
    return this.deliveryService.getDashboard(user.id);
  }

  @Get('offers')
  @ApiOperation({ summary: 'List available delivery requests (approved & online riders only)' })
  listOffers(@CurrentUser() user: AuthUser) {
    return this.deliveryService.listAvailableOffers(user.id);
  }

  @Post('offers/:assignmentId/accept')
  @ApiOperation({ summary: 'Atomically accept delivery offer (prevents duplicate assignment)' })
  acceptOffer(
    @CurrentUser() user: AuthUser,
    @Param('assignmentId') assignmentId: string,
  ) {
    return this.deliveryService.acceptOffer(user.id, assignmentId);
  }

  @Post('offers/:assignmentId/reject')
  @ApiOperation({ summary: 'Reject an open delivery request' })
  rejectOffer(
    @CurrentUser() user: AuthUser,
    @Param('assignmentId') assignmentId: string,
  ) {
    return this.deliveryService.rejectOffer(user.id, assignmentId);
  }

  @Patch('assignments/:assignmentId/arrived')
  @ApiOperation({ summary: 'Mark arrival at restaurant for pickup' })
  markArrived(
    @CurrentUser() user: AuthUser,
    @Param('assignmentId') assignmentId: string,
  ) {
    return this.deliveryService.markArrivedAtRestaurant(user.id, assignmentId);
  }

  @Patch('assignments/:assignmentId/pickup')
  @ApiOperation({ summary: 'Confirm pickup from restaurant' })
  confirmPickup(
    @CurrentUser() user: AuthUser,
    @Param('assignmentId') assignmentId: string,
    @Body() dto: ConfirmPickupDto,
  ) {
    return this.deliveryService.confirmPickup(user.id, assignmentId, dto);
  }

  @Patch('assignments/:assignmentId/complete')
  @ApiOperation({ summary: 'Complete delivery (strict customer OTP verification required)' })
  completeDelivery(
    @CurrentUser() user: AuthUser,
    @Param('assignmentId') assignmentId: string,
    @Body() dto: CompleteDeliveryDto,
  ) {
    return this.deliveryService.completeDelivery(user.id, assignmentId, dto);
  }

  @Patch('assignments/:assignmentId/fail')
  @ApiOperation({ summary: 'Report failed delivery with reason' })
  reportFailed(
    @CurrentUser() user: AuthUser,
    @Param('assignmentId') assignmentId: string,
    @Body() dto: ReportFailedDeliveryDto,
  ) {
    return this.deliveryService.reportFailedDelivery(user.id, assignmentId, dto);
  }

  @Post('location')
  @ApiOperation({ summary: 'Record rider GPS coordinate (requires consent & online status)' })
  updateLocation(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateRiderLocationDto,
  ) {
    return this.deliveryService.updateLocation(user.id, dto);
  }

  @Get('earnings')
  @ApiOperation({ summary: 'Rider earnings summary (estimated vs confirmed payouts)' })
  getEarnings(
    @CurrentUser() user: AuthUser,
    @Query('range') range: 'daily' | 'weekly' | 'monthly' = 'weekly',
  ) {
    return this.deliveryService.getEarnings(user.id, range);
  }

  @Get('assignments')
  @ApiOperation({ summary: 'List delivery history for authenticated rider' })
  listHistory(@CurrentUser() user: AuthUser) {
    return this.deliveryService.listHistory(user.id);
  }
}
