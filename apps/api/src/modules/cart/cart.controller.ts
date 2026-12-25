import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { UserRole } from '@biteroute/db';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import { CartService } from './cart.service';

class AddCartItemDto {
  @IsUUID()
  menuItemId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  quantity!: number;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  selectedCustomizationIds?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(250)
  specialInstructions?: string;

  @IsOptional()
  @IsBoolean()
  replaceCart?: boolean;
}

class UpdateCartQtyDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(20)
  quantity!: number;
}

class ApplyCouponDto {
  @IsString()
  @MaxLength(40)
  code!: string;
}

@ApiTags('Cart')
@ApiBearerAuth()
@Roles(UserRole.CUSTOMER)
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  @ApiOperation({ summary: 'Get authenticated customer cart with server-calculated totals' })
  getCart(@CurrentUser() user: AuthUser) {
    return this.cartService.getOrCreateCart(user.id);
  }

  @Post('items')
  @ApiOperation({ summary: 'Add a menu item (with customizations) to cart' })
  addItem(@CurrentUser() user: AuthUser, @Body() dto: AddCartItemDto) {
    return this.cartService.addItem(
      user.id,
      dto.menuItemId,
      dto.quantity,
      dto.selectedCustomizationIds ?? [],
      dto.specialInstructions,
      dto.replaceCart ?? false,
    );
  }

  @Patch('items/:itemId')
  @ApiOperation({ summary: 'Update cart item quantity (0 removes item)' })
  updateItem(
    @CurrentUser() user: AuthUser,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateCartQtyDto,
  ) {
    return this.cartService.updateItemQuantity(user.id, itemId, dto.quantity);
  }

  @Delete('items/:itemId')
  @ApiOperation({ summary: 'Remove an item from cart' })
  removeItem(@CurrentUser() user: AuthUser, @Param('itemId') itemId: string) {
    return this.cartService.removeItem(user.id, itemId);
  }

  @Delete()
  @ApiOperation({ summary: 'Clear entire cart' })
  clear(@CurrentUser() user: AuthUser) {
    return this.cartService.clearCart(user.id);
  }

  @Post('apply-coupon')
  @ApiOperation({ summary: 'Validate and apply a coupon code to the cart' })
  applyCoupon(@CurrentUser() user: AuthUser, @Body() dto: ApplyCouponDto) {
    return this.cartService.applyCoupon(user.id, dto.code);
  }

  @Delete('coupon')
  @ApiOperation({ summary: 'Remove applied coupon from the cart' })
  removeCoupon(@CurrentUser() user: AuthUser) {
    return this.cartService.removeCoupon(user.id);
  }
}
