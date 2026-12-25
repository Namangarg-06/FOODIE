import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@biteroute/db';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import { TrackingService } from './tracking.service';

@ApiTags('Real-Time Tracking & Maps')
@ApiBearerAuth()
@Controller('tracking')
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  @Get('order/:orderId')
  @ApiOperation({ summary: 'Authorized live tracking snapshot for an order' })
  getOrderTracking(
    @CurrentUser() user: AuthUser,
    @Param('orderId') orderId: string,
  ) {
    return this.trackingService.getCustomerTrackingSnapshot(user, orderId);
  }

  @Get('route-eta')
  @ApiOperation({ summary: 'Server-side Google Maps Directions route & estimated ETA' })
  getRouteEta(
    @Query('originLat') originLat: string,
    @Query('originLng') originLng: string,
    @Query('destLat') destLat: string,
    @Query('destLng') destLng: string,
  ) {
    return this.trackingService.getRouteEta(
      Number(originLat),
      Number(originLng),
      Number(destLat),
      Number(destLng),
    );
  }

  @Roles(UserRole.ADMIN)
  @Get('admin/active')
  @ApiOperation({ summary: 'Admin live deliveries overview (approximate coords & delay flags)' })
  getAdminActive() {
    return this.trackingService.getAdminActiveDeliveries();
  }
}
