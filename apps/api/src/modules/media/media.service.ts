import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';

export type MediaCategory = 'MENU_ITEM' | 'LOGO' | 'COVER' | 'DOCUMENT';

const ALLOWED_IMAGE_MIMES = new Map<string, string>([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

const ALLOWED_DOC_MIMES = new Map<string, string>([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['application/pdf', 'pdf'],
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Validates image/document upload metadata and registers an object-storage key
   * inside `media_assets`. Raw file bytes are NEVER stored in PostgreSQL!
   *
   * Storage backend is configured via environment variables:
   *   S3_ENDPOINT, S3_BUCKET, S3_PUBLIC_URL, S3_REGION
   */
  async createUploadSlot(
    ownerUserId: string,
    params: {
      category: MediaCategory;
      mimeType: string;
      sizeBytes: number;
    },
  ) {
    const isDocument = params.category === 'DOCUMENT';
    const allowedMap = isDocument ? ALLOWED_DOC_MIMES : ALLOWED_IMAGE_MIMES;
    const maxBytes = isDocument ? MAX_DOC_BYTES : MAX_IMAGE_BYTES;

    const ext = allowedMap.get(params.mimeType.toLowerCase());
    if (!ext) {
      const allowedList = Array.from(allowedMap.keys()).join(', ');
      throw new BadRequestException(
        `Unsupported file type "${params.mimeType}". Allowed: ${allowedList}`,
      );
    }

    if (params.sizeBytes <= 0 || params.sizeBytes > maxBytes) {
      throw new BadRequestException(
        `File size must be between 1 byte and ${Math.round(maxBytes / (1024 * 1024))} MB.`,
      );
    }

    // Safe UUID object key prevents path traversal & filename collisions
    const folder = params.category.toLowerCase();
    const objectKey = `${folder}/${ownerUserId}/${randomUUID()}.${ext}`;
    const publicBase = this.configService.get<string>(
      'S3_PUBLIC_URL',
      'http://localhost:9000/biteroute-media',
    );
    const bucket = this.configService.get<string>('S3_BUCKET', 'biteroute-media');
    const endpoint = this.configService.get<string>(
      'S3_ENDPOINT',
      'http://localhost:9000',
    );
    const publicUrl = isDocument ? null : `${publicBase.replace(/\/$/, '')}/${objectKey}`;

    const asset = await this.prisma.mediaAsset.create({
      data: {
        ownerUserId,
        category: params.category,
        objectKey,
        publicUrl,
        mimeType: params.mimeType.toLowerCase(),
        sizeBytes: params.sizeBytes,
        isPrivate: isDocument,
      },
    });

    return {
      asset,
      storage: {
        endpoint,
        bucket,
        objectKey,
        isPrivate: isDocument,
        uploadNote:
          'Upload file bytes directly to object storage (MinIO/S3) using a signed PUT URL, then attach asset.publicUrl (or asset.objectKey for private KYC docs).',
      },
    };
  }

  async listMyAssets(ownerUserId: string, category?: MediaCategory) {
    return this.prisma.mediaAsset.findMany({
      where: {
        ownerUserId,
        ...(category ? { category } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async deleteMyAsset(ownerUserId: string, assetId: string) {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id: assetId, ownerUserId },
    });
    if (!asset) {
      throw new NotFoundException('Media asset not found.');
    }
    await this.prisma.mediaAsset.delete({ where: { id: asset.id } });
    return { deleted: true, objectKey: asset.objectKey };
  }
}
