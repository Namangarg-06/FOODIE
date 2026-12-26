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
  AssignAdminRoleDto,
  CreateCityDto,
  PersonalizationConsentDto,
  RecommendationsQueryDto,
  ScoreRidersDto,
  SmartSearchQueryDto,
  UpdateCityDto,
} from './dto/intelligence.dto';
import { IntelligenceService } from './intelligence.service';

@ApiTags('Intelligence, Multi-City & BI')
@Controller('intelligence')
export class IntelligenceController {
  constructor(private readonly intelligenceService: IntelligenceService) {}

  @ApiBearerAuth()
  @Post('personalization-consent')
  @ApiOperation({ summary: 'Allow customer to opt in/out of recommendation personalization' })
  setPersonalization(
    @CurrentUser() user: AuthUser,
    @Body() dto: PersonalizationConsentDto,
  ) {
    return this.intelligenceService.setPersonalizationPreference(
      user.id,
      dto.allowPersonalization,
    );
  }

  @ApiBearerAuth()
  @Get('recommendations')
  @ApiOperation({ summary: 'Consent-aware, explainable food recommendations (no medical claims)' })
  getRecommendations(
    @CurrentUser() user: AuthUser,
    @Query() query: RecommendationsQueryDto,
  ) {
    return this.intelligenceService.getRecommendations(user.id, query);
  }

  @Public()
  @Get('search')
  @ApiOperation({ summary: 'Typo-tolerant smart search across restaurants, foods, mess & plans' })
  smartSearch(@Query() query: SmartSearchQueryDto) {
    return this.intelligenceService.smartSearch(null, query);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('search/stats')
  getSearchStats() {
    return this.intelligenceService.getSearchConversionStats();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('allocation/score-riders')
  @ApiOperation({ summary: 'Score eligible riders with fresh GPS (excludes stale/missing GPS)' })
  scoreRiders(@Body() dto: ScoreRidersDto) {
    return this.intelligenceService.scoreEligibleRiders(dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('bi')
  @ApiOperation({ summary: 'Advanced BI & clearly labeled ESTIMATE_ONLY demand forecast' })
  getBi() {
    return this.intelligenceService.getBusinessIntelligence();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN, UserRole.RESTAURANT_PARTNER)
  @Get('restaurants/:restaurantId/insights')
  getRestaurantInsights(
    @CurrentUser() user: AuthUser,
    @Param('restaurantId') restaurantId: string,
  ) {
    return this.intelligenceService.getRestaurantInsights(restaurantId, user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('cities')
  listCities() {
    return this.intelligenceService.listCities();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('cities')
  createCity(@CurrentUser() admin: AuthUser, @Body() dto: CreateCityDto) {
    return this.intelligenceService.createCity(admin.id, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Patch('cities/:cityId')
  updateCity(
    @CurrentUser() admin: AuthUser,
    @Param('cityId') cityId: string,
    @Body() dto: UpdateCityDto,
  ) {
    return this.intelligenceService.updateCity(admin.id, cityId, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('admin-roles')
  listAdminRoles() {
    return this.intelligenceService.listAdminRoles();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('admin-roles')
  assignAdminRole(
    @CurrentUser() admin: AuthUser,
    @Body() dto: AssignAdminRoleDto,
  ) {
    return this.intelligenceService.assignAdminRole(admin.id, dto);
  }
}
