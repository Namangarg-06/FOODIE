import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsString, Min } from 'class-validator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/types/auth-user.type';
import { MediaCategory, MediaService } from './media.service';

class RequestUploadSlotDto {
  @IsIn(['MENU_ITEM', 'LOGO', 'COVER', 'DOCUMENT'])
  category!: MediaCategory;

  @IsString()
  mimeType!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  sizeBytes!: number;
}

@ApiTags('Media & Object Storage')
@ApiBearerAuth()
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload-slot')
  @ApiOperation({
    summary: 'Validate image/document MIME & size and allocate an S3/MinIO object key (no blobs in DB)',
  })
  requestSlot(
    @CurrentUser() user: AuthUser,
    @Body() dto: RequestUploadSlotDto,
  ) {
    return this.mediaService.createUploadSlot(user.id, dto);
  }

  @Get('my')
  @ApiOperation({ summary: 'List own uploaded media metadata' })
  listMine(
    @CurrentUser() user: AuthUser,
    @Query('category') category?: MediaCategory,
  ) {
    return this.mediaService.listMyAssets(user.id, category);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete own media metadata entry' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.mediaService.deleteMyAsset(user.id, id);
  }
}
