import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { SupportTicketStatus, TicketPriority, UserRole } from '@biteroute/db';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import { SupportService } from './support.service';

class CreateTicketDto {
  @IsOptional()
  @IsUUID()
  orderId?: string;

  @IsString()
  @MaxLength(60)
  category!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(180)
  subject!: string;

  @IsString()
  @MinLength(5)
  @MaxLength(1500)
  description!: string;

  @IsOptional()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;
}

class AddMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1500)
  message!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachmentUrls?: string[];

  @IsOptional()
  @IsBoolean()
  isInternalNote?: boolean;
}

class TransitionTicketDto {
  @IsEnum(SupportTicketStatus)
  status!: SupportTicketStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  @IsOptional()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;
}

@ApiTags('Customer Support & Disputes')
@ApiBearerAuth()
@Controller('support')
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Post('tickets')
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateTicketDto) {
    return this.supportService.createTicket(user.id, dto);
  }

  @Get('tickets/my')
  listMine(@CurrentUser() user: AuthUser) {
    return this.supportService.listMyTickets(user.id);
  }

  @Get('tickets/:ticketId')
  getDetail(@CurrentUser() user: AuthUser, @Param('ticketId') ticketId: string) {
    return this.supportService.getTicketDetail(user, ticketId);
  }

  @Post('tickets/:ticketId/messages')
  addMessage(
    @CurrentUser() user: AuthUser,
    @Param('ticketId') ticketId: string,
    @Body() dto: AddMessageDto,
  ) {
    return this.supportService.addMessage(user, ticketId, dto);
  }

  @Roles(UserRole.ADMIN)
  @Patch('admin/tickets/:ticketId/transition')
  transition(
    @CurrentUser() admin: AuthUser,
    @Param('ticketId') ticketId: string,
    @Body() dto: TransitionTicketDto,
  ) {
    return this.supportService.transitionTicket(
      admin.id,
      ticketId,
      dto.status,
      dto.note,
      dto.priority,
    );
  }

  @Roles(UserRole.ADMIN)
  @Get('admin/analytics')
  analytics() {
    return this.supportService.getQualityAnalytics();
  }
}
