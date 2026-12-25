import { Module } from '@nestjs/common';
import { CartModule } from '../cart/cart.module';
import { OrdersController } from './orders.controller';

@Module({
  imports: [CartModule],
  controllers: [OrdersController],
})
export class OrdersModule {}
