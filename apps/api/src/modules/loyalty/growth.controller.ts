import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@biteroute/db';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import {
  CreateCampaignDto,
  CreateQrCodeDto,
  GrowthScenarioInputDto,
  RestaurantBenefitDto,
  UpdateCampaignStatusDto,
} from './dto/growth.dto';
import { GrowthService } from './growth.service';

@ApiTags('Growth, Campaigns & QR Marketing')
@Controller('growth')
export class GrowthController {
  constructor(private readonly growthService: GrowthService) {}

  @Public()
  @Post('qr-codes/:code/scan')
  @ApiOperation({ summary: 'Record a QR code scan (never counted as a completed order)' })
  recordQrScan(@Param('code') code: string) {
    return this.growthService.recordQrScan(code);
  }

  @Public()
  @Get('qr-codes/:code/target')
  @ApiOperation({ summary: 'Lookup active QR code destination URL' })
  getQrTarget(@Param('code') code: string) {
    return this.growthService.getQrTarget(code);
  }

  @Public()
  @Post('restaurant-benefit')
  @ApiOperation({ summary: 'Commission comparison calculator (no guaranteed sales)' })
  restaurantBenefit(@Body() dto: RestaurantBenefitDto) {
    return this.growthService.calculateRestaurantBenefit(dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('campaigns')
  listCampaigns() {
    return this.growthService.listCampaigns();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('campaigns')
  createCampaign(
    @CurrentUser() admin: AuthUser,
    @Body() dto: CreateCampaignDto,
  ) {
    return this.growthService.createCampaign(admin.id, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Patch('campaigns/:id/status')
  updateCampaignStatus(
    @CurrentUser() admin: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateCampaignStatusDto,
  ) {
    return this.growthService.updateCampaignStatus(admin.id, id, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('qr-codes')
  listQrCodes() {
    return this.growthService.listQrCodes();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('qr-codes')
  createQrCode(
    @CurrentUser() admin: AuthUser,
    @Body() dto: CreateQrCodeDto,
  ) {
    return this.growthService.createQrCode(admin.id, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('analytics')
  getGrowthAnalytics() {
    return this.growthService.getGrowthAnalytics();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('scenarios')
  calculateScenario(@Body() dto: GrowthScenarioInputDto) {
    return this.growthService.calculateGrowthScenario(dto);
  }
}
