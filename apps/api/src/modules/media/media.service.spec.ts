import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MediaService } from './media.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('MediaService (validation & safe object storage keys)', () => {
  let service: MediaService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      mediaAsset: {
        create: jest.fn(({ data }: any) => ({ id: 'asset-1', ...data })),
      },
    };
    const config = {
      get: jest.fn((_key: string, fallback: string) => fallback),
    } as unknown as ConfigService;

    service = new MediaService(prisma as PrismaService, config);
  });

  it('rejects unsupported MIME types for food images', async () => {
    await expect(
      service.createUploadSlot('u1', {
        category: 'MENU_ITEM',
        mimeType: 'application/x-msdownload',
        sizeBytes: 1024,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects images larger than 5 MB', async () => {
    await expect(
      service.createUploadSlot('u1', {
        category: 'COVER',
        mimeType: 'image/jpeg',
        sizeBytes: 6 * 1024 * 1024,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('allocates safe private object key with null publicUrl for KYC documents', async () => {
    const result = await service.createUploadSlot('u1', {
      category: 'DOCUMENT',
      mimeType: 'application/pdf',
      sizeBytes: 200_000,
    });
    expect(result.asset.isPrivate).toBe(true);
    expect(result.asset.publicUrl).toBeNull();
    expect(result.asset.objectKey).toMatch(/^document\/u1\/.*\.pdf$/);
  });
});
