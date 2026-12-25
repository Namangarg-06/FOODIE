import { Module } from '@nestjs/common';
import { GrowthController } from './growth.controller';
import { GrowthService } from './growth.service';
import { LoyaltyController } from './loyalty.controller';
import { LoyaltyService } from './loyalty.service';

@Module({
  controllers: [LoyaltyController, GrowthController],
  providers: [LoyaltyService, GrowthService],
  exports: [LoyaltyService, GrowthService],
})
export class LoyaltyModule {}
