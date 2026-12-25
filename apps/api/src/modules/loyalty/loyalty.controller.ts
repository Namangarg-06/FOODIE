import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { UserRole } from '@biteroute/db';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import { LoyaltyService } from './loyalty.service';

class ApplyReferralDto {
  @IsString()
  @MinLength(4)
  @MaxLength(20)
  code!: string;
}

@ApiTags('Loyalty, Referrals & Reward Credits')
@ApiBearerAuth()
@Controller('loyalty')
export class LoyaltyController {
  constructor(private readonly loyaltyService: LoyaltyService) {}

  @Roles(UserRole.CUSTOMER)
  @Get('referral-code')
  @ApiOperation({ summary: 'Get or generate unique referral code' })
  getCode(@CurrentUser() user: AuthUser) {
    return this.loyaltyService.getOrCreateReferralCode(user.id);
  }

  @Roles(UserRole.CUSTOMER)
  @Post('referrals/apply')
  @ApiOperation({ summary: 'Apply a friend referral code (blocks self & duplicate referrals)' })
  applyCode(@CurrentUser() user: AuthUser, @Body() dto: ApplyReferralDto) {
    return this.loyaltyService.applyReferralCode(user.id, dto.code);
  }

  @Roles(UserRole.CUSTOMER)
  @Get('referrals/my')
  listReferrals(@CurrentUser() user: AuthUser) {
    return this.loyaltyService.listMyReferrals(user.id);
  }

  @Roles(UserRole.CUSTOMER)
  @Get('wallet')
  @ApiOperation({ summary: 'View non-cashable promotional reward credits & ledger' })
  getWallet(@CurrentUser() user: AuthUser) {
    return this.loyaltyService.getMyWallet(user.id);
  }

  @Roles(UserRole.ADMIN)
  @Get('admin/marketing-summary')
  getMarketingSummary() {
    return this.loyaltyService.getAdminMarketingSummary();
  }

  @Roles(UserRole.ADMIN)
  @Get('admin/segments')
  getSegments() {
    return this.loyaltyService.getCustomerSegments();
  }
}
