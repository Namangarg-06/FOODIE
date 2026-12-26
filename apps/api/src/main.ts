import 'reflect-metadata';
import { Logger, ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { TransformResponseInterceptor } from './common/interceptors/response.interceptor';

async function bootstrap() {
  // rawBody: true is REQUIRED so Razorpay webhook HMAC-SHA256 verification
  // validates the exact unmodified request bytes.
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // Security headers
  app.use(helmet());

  // Trust reverse proxy headers (X-Forwarded-For / X-Forwarded-Proto) in staging/production
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');
  if (nodeEnv === 'production' || nodeEnv === 'staging' || process.env.TRUST_PROXY === '1') {
    const httpAdapter = app.getHttpAdapter();
    const expressInstance = httpAdapter.getInstance();
    if (typeof expressInstance?.set === 'function') {
      expressInstance.set('trust proxy', 1);
    }
  }

  // CORS allowlist from environment variable
  const corsOrigins = configService
    .get<string>('CORS_ORIGINS', 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key', 'X-Request-Id'],
  });

  // API versioning -> /v1/...
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  // Global request validation (reject unknown properties & auto-transform DTO types)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Global consistent error & success response envelopes
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new TransformResponseInterceptor());

  // Graceful shutdown for Docker/Kubernetes
  app.enableShutdownHooks();

  // Swagger / OpenAPI docs (disabled in production unless explicitly wanted)
  if (configService.get<string>('NODE_ENV') !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('BiteRoute API')
      .setDescription(
        'Unified REST API for Customer App, Restaurant Partner App, Delivery Partner App, and Admin Web Dashboard.',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document);
  }

  const port = configService.get<number>('API_PORT', 4000);
  // Bind 0.0.0.0 so Docker, Render, Railway, and Cloud Run health checks reach the server
  await app.listen(port, '0.0.0.0');
  logger.log(`BiteRoute API running on port ${port} (prefix /v1, env=${nodeEnv})`);
  if (nodeEnv !== 'production') {
    logger.log(`Swagger docs available at http://localhost:${port}/docs`);
  }
}

bootstrap();
