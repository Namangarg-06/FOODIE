import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { TransformResponseInterceptor } from '../src/common/interceptors/response.interceptor';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Auth & RBAC (e2e — requires running PostgreSQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const uniqueSuffix = Date.now();
  const customerEmail = `cust.${uniqueSuffix}@test.biteroute.local`;
  const partnerEmail = `partner.${uniqueSuffix}@test.biteroute.local`;
  const riderEmail = `rider.${uniqueSuffix}@test.biteroute.local`;
  const password = 'TestStrongPassword@123';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalInterceptors(new TransformResponseInterceptor());
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({
        where: {
          email: { in: [customerEmail, partnerEmail, riderEmail] },
        },
      });
    }
    if (app) {
      await app.close();
    }
  });

  it('registers customer, logs in, rejects invalid password, tests profile & addresses, and enforces RBAC', async () => {
    // 1. Customer register
    const regRes = await request(app.getHttpServer())
      .post('/v1/auth/register')
      .send({ fullName: 'Test Customer', email: customerEmail, password })
      .expect(201);

    expect(regRes.body.data.user.role).toBe('CUSTOMER');
    expect(regRes.body.data.user.passwordHash).toBeUndefined();

    // 2. Customer login
    const loginRes = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ identifier: customerEmail, password })
      .expect(200);
    const customerToken = loginRes.body.data.tokens.accessToken;

    // 3. Invalid password rejected
    await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ identifier: customerEmail, password: 'WrongPassword@1' })
      .expect(401);

    // 4. Customer RBAC blocks partner, delivery, and admin endpoints
    await request(app.getHttpServer())
      .get('/v1/partner/profile')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/v1/delivery/profile')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/v1/admin/dashboard')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);

    // 5. Profile & Address CRUD
    const meRes = await request(app.getHttpServer())
      .get('/v1/users/me')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
    expect(meRes.body.data.email).toBe(customerEmail);

    const addrRes = await request(app.getHttpServer())
      .post('/v1/addresses')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        label: 'Home',
        addressLine1: '10 Test Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        latitude: 12.9716,
        longitude: 77.5946,
        isDefault: true,
      })
      .expect(201);

    const addressId = addrRes.body.data.id;

    await request(app.getHttpServer())
      .patch(`/v1/addresses/${addressId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ label: 'Updated Home' })
      .expect(200);

    const listAddrRes = await request(app.getHttpServer())
      .get('/v1/addresses')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
    expect(listAddrRes.body.data).toHaveLength(1);

    await request(app.getHttpServer())
      .delete(`/v1/addresses/${addressId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
  });

  it('registers restaurant partner & delivery partner with PENDING approval status', async () => {
    const partnerRes = await request(app.getHttpServer())
      .post('/v1/auth/partner/register')
      .send({
        fullName: 'Test Partner',
        email: partnerEmail,
        password,
        businessName: 'Test Kitchen',
      })
      .expect(201);
    expect(partnerRes.body.data.partner.approvalStatus).toBe('PENDING');

    const riderRes = await request(app.getHttpServer())
      .post('/v1/auth/delivery/register')
      .send({
        fullName: 'Test Rider',
        email: riderEmail,
        password,
        vehicleType: 'SCOOTER',
      })
      .expect(201);
    expect(riderRes.body.data.deliveryPartner.approvalStatus).toBe('PENDING');

    // Unapproved rider cannot go online
    await request(app.getHttpServer())
      .patch('/v1/delivery/availability')
      .set('Authorization', `Bearer ${riderRes.body.data.tokens.accessToken}`)
      .send({ isOnline: true })
      .expect(403);
  });
});
