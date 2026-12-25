import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AlertStatus, LeadStage, UserRole } from '@biteroute/db';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import {
  CalculateUnitEconomicsDto,
  CreateDeliveryZoneDto,
  CreatePilotFeedbackDto,
  CreateRestaurantLeadDto,
  ToggleZoneDto,
  UpdateAlertStatusDto,
  UpdateDeliveryZoneDto,
  UpdateOperatingModeDto,
  UpdatePilotBudgetDto,
  UpdatePilotTargetsDto,
  UpdateRestaurantLeadDto,
  UpsertRiderOnboardingDto,
} from './dto/pilot.dto';
import { PilotService } from './pilot.service';

@ApiTags('Pilot Operations (Indore)')
@ApiBearerAuth()
@Controller('pilot')
export class PilotController {
  constructor(private readonly pilotService: PilotService) {}

  // Authenticated customer/partner feedback submission
  @Post('feedback')
  @ApiOperation({ summary: 'Submit structured pilot feedback' })
  submitFeedback(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreatePilotFeedbackDto,
  ) {
    return this.pilotService.submitFeedback(user.id, dto);
  }

  // All remaining routes strictly ADMIN-only
  @Roles(UserRole.ADMIN)
  @Get('dashboard')
  @ApiOperation({ summary: 'Daily pilot operations dashboard (live DB data only)' })
  getDashboard() {
    return this.pilotService.getPilotDashboard();
  }

  @Roles(UserRole.ADMIN)
  @Get('zones')
  listZones() {
    return this.pilotService.listZones();
  }

  @Roles(UserRole.ADMIN)
  @Post('zones')
  createZone(
    @CurrentUser() admin: AuthUser,
    @Body() dto: CreateDeliveryZoneDto,
  ) {
    return this.pilotService.createZone(admin.id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Patch('zones/:id')
  updateZone(
    @CurrentUser() admin: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateDeliveryZoneDto,
  ) {
    return this.pilotService.updateZone(admin.id, id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Patch('zones/:id/toggle')
  toggleZone(
    @CurrentUser() admin: AuthUser,
    @Param('id') id: string,
    @Body() dto: ToggleZoneDto,
  ) {
    return this.pilotService.toggleZone(admin.id, id, dto.isActive);
  }

  @Roles(UserRole.ADMIN)
  @Get('mode')
  getOperatingMode() {
    return this.pilotService.getOperatingMode();
  }

  @Roles(UserRole.ADMIN)
  @Patch('mode')
  updateOperatingMode(
    @CurrentUser() admin: AuthUser,
    @Body() dto: UpdateOperatingModeDto,
  ) {
    return this.pilotService.updateOperatingMode(admin.id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Get('leads')
  listLeads(@Query('stage') stage?: LeadStage) {
    return this.pilotService.listLeads(stage);
  }

  @Roles(UserRole.ADMIN)
  @Post('leads')
  createLead(
    @CurrentUser() admin: AuthUser,
    @Body() dto: CreateRestaurantLeadDto,
  ) {
    return this.pilotService.createLead(admin.id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Patch('leads/:id')
  updateLead(
    @CurrentUser() admin: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateRestaurantLeadDto,
  ) {
    return this.pilotService.updateLead(admin.id, id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Get('riders/onboarding')
  listRiderOnboardings() {
    return this.pilotService.listRiderOnboardings();
  }

  @Roles(UserRole.ADMIN)
  @Patch('riders/onboarding/:deliveryPartnerId')
  upsertRiderOnboarding(
    @CurrentUser() admin: AuthUser,
    @Param('deliveryPartnerId') deliveryPartnerId: string,
    @Body() dto: UpsertRiderOnboardingDto,
  ) {
    return this.pilotService.upsertRiderOnboarding(admin.id, deliveryPartnerId, dto);
  }

  @Roles(UserRole.ADMIN)
  @Get('alerts')
  listAlerts(@Query('status') status?: AlertStatus) {
    return this.pilotService.listAlerts(status);
  }

  @Roles(UserRole.ADMIN)
  @Post('alerts/scan')
  scanAlerts(@CurrentUser() admin: AuthUser) {
    return this.pilotService.scanOperationalAlerts(admin.id);
  }

  @Roles(UserRole.ADMIN)
  @Patch('alerts/:id')
  updateAlert(
    @CurrentUser() admin: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateAlertStatusDto,
  ) {
    return this.pilotService.updateAlert(admin.id, id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Post('unit-economics')
  calculateUnitEconomics(@Body() dto: CalculateUnitEconomicsDto) {
    return this.pilotService.calculateUnitEconomics(dto);
  }

  @Roles(UserRole.ADMIN)
  @Get('kpis')
  getKpis() {
    return this.pilotService.getKpisAndTargets();
  }

  @Roles(UserRole.ADMIN)
  @Put('kpis')
  updateTargets(
    @CurrentUser() admin: AuthUser,
    @Body() dto: UpdatePilotTargetsDto,
  ) {
    return this.pilotService.updateTargets(admin.id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Get('budget')
  getBudget() {
    return this.pilotService.getBudgetAssumptions();
  }

  @Roles(UserRole.ADMIN)
  @Put('budget')
  updateBudget(
    @CurrentUser() admin: AuthUser,
    @Body() dto: UpdatePilotBudgetDto,
  ) {
    return this.pilotService.updateBudgetAssumptions(admin.id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Get('feedback')
  listFeedback() {
    return this.pilotService.listFeedbackAndTrends();
  }
}
