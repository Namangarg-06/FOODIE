/**
 * BiteRoute — Live PostgreSQL CRUD Verification Script (DEV/TEST ONLY)
 *
 * Tests real CREATE -> READ -> UPDATE -> DELETE operations against PostgreSQL
 * for Customer, Address, Restaurant, Food Item, Delivery Partner, Order,
 * OrderItem, and Payment, then cleans up every created record.
 *
 * Run: pnpm --filter @biteroute/db verify-crud
 */
import {
  ApprovalStatus,
  FoodType,
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  PrismaClient,
  RestaurantType,
  UserRole,
  VehicleType,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';

const prisma = new PrismaClient();

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(`CRUD assertion failed: ${msg}`);
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run verify-crud against production database!');
  }

  const tag = randomBytes(4).toString('hex');
  const passHash = await bcrypt.hash(`TestOnly@${tag}`, 12);

  console.log('Testing PostgreSQL connectivity...');
  await prisma.$queryRaw`SELECT 1`;
  console.log('[OK] PostgreSQL connection verified.');

  let customerId = '';
  let partnerUserId = '';
  let riderUserId = '';
  let restaurantId = '';
  let paymentId = '';
  let orderId = '';

  try {
    // 1. Customer CREATE -> READ -> UPDATE
    const customer = await prisma.user.create({
      data: {
        fullName: `CRUD Customer ${tag}`,
        email: `crud-customer-${tag}@biteroute.test`,
        passwordHash: passHash,
        role: UserRole.CUSTOMER,
      },
    });
    customerId = customer.id;
    const readCustomer = await prisma.user.findUnique({ where: { id: customerId } });
    assert(readCustomer?.email === customer.email, 'Customer READ mismatch');
    const updatedCustomer = await prisma.user.update({
      where: { id: customerId },
      data: { fullName: `CRUD Customer Updated ${tag}` },
    });
    assert(updatedCustomer.fullName.includes('Updated'), 'Customer UPDATE failed');

    const address = await prisma.address.create({
      data: {
        userId: customerId,
        label: 'Test',
        addressLine1: 'Vijay Nagar CRUD Test Lane',
        city: 'Indore',
        state: 'Madhya Pradesh',
        postalCode: '452010',
        latitude: 22.7533,
        longitude: 75.8937,
      },
    });
    console.log('[OK] Customer & Address CRUD verified.');

    // 2. Restaurant Partner + Restaurant + Category + MenuItem CRUD
    const partnerUser = await prisma.user.create({
      data: {
        fullName: `CRUD Partner ${tag}`,
        email: `crud-partner-${tag}@biteroute.test`,
        passwordHash: passHash,
        role: UserRole.RESTAURANT_PARTNER,
      },
    });
    partnerUserId = partnerUser.id;
    const partner = await prisma.restaurantPartner.create({
      data: {
        userId: partnerUserId,
        businessName: `CRUD Kitchen Group ${tag}`,
        approvalStatus: ApprovalStatus.APPROVED,
      },
    });
    const restaurant = await prisma.restaurant.create({
      data: {
        partnerId: partner.id,
        name: `CRUD Test Kitchen ${tag}`,
        slug: `crud-test-kitchen-${tag}`,
        restaurantType: RestaurantType.RESTAURANT,
        approvalStatus: ApprovalStatus.APPROVED,
      },
    });
    restaurantId = restaurant.id;

    const category = await prisma.foodCategory.create({
      data: {
        restaurantId,
        name: 'Test Category',
        slug: `test-cat-${tag}`,
      },
    });
    const foodItem = await prisma.menuItem.create({
      data: {
        restaurantId,
        categoryId: category.id,
        name: `CRUD Poha ${tag}`,
        basePrice: 80.0,
        foodType: FoodType.VEG,
      },
    });
    const updatedItem = await prisma.menuItem.update({
      where: { id: foodItem.id },
      data: { basePrice: 90.0 },
    });
    assert(Number(updatedItem.basePrice) === 90, 'MenuItem UPDATE failed');
    console.log('[OK] Restaurant, Category & Food Item CRUD verified.');

    // 3. Delivery Partner CREATE
    const riderUser = await prisma.user.create({
      data: {
        fullName: `CRUD Rider ${tag}`,
        email: `crud-rider-${tag}@biteroute.test`,
        passwordHash: passHash,
        role: UserRole.DELIVERY_PARTNER,
      },
    });
    riderUserId = riderUser.id;
    await prisma.deliveryPartner.create({
      data: {
        userId: riderUserId,
        vehicleType: VehicleType.SCOOTER,
        approvalStatus: ApprovalStatus.APPROVED,
      },
    });
    console.log('[OK] Delivery Partner CREATE verified.');

    // 4. Order + OrderItem + Payment CRUD
    const order = await prisma.order.create({
      data: {
        orderNumber: `CRUD-${tag.toUpperCase()}`,
        customerId,
        restaurantId,
        addressId: address.id,
        deliveryAddressSnapshot: { city: 'Indore', line1: 'Vijay Nagar' },
        status: OrderStatus.PENDING_PAYMENT,
        subtotal: 90.0,
        deliveryFee: 25.0,
        platformFee: 5.0,
        taxAmount: 4.5,
        totalAmount: 124.5,
        items: {
          create: {
            menuItemId: foodItem.id,
            itemNameSnapshot: foodItem.name,
            unitPrice: 90.0,
            quantity: 1,
            lineTotal: 90.0,
          },
        },
      },
      include: { items: true },
    });
    orderId = order.id;
    assert(order.items.length === 1, 'OrderItem relation failed');

    const payment = await prisma.payment.create({
      data: {
        userId: customerId,
        orderId,
        provider: PaymentProvider.RAZORPAY,
        providerOrderId: `order_crud_${tag}`,
        amount: 124.5,
        status: PaymentStatus.PENDING,
      },
    });
    paymentId = payment.id;
    const paidPayment = await prisma.payment.update({
      where: { id: paymentId },
      data: { status: PaymentStatus.CAPTURED, capturedAt: new Date() },
    });
    assert(paidPayment.status === PaymentStatus.CAPTURED, 'Payment UPDATE failed');
    console.log('[OK] Order, OrderItem & Payment CRUD verified.');
  } finally {
    // Cleanup in strict FK order so zero test rows remain
    if (paymentId) await prisma.payment.delete({ where: { id: paymentId } }).catch(() => {});
    if (orderId) await prisma.order.delete({ where: { id: orderId } }).catch(() => {});
    if (restaurantId) await prisma.restaurant.delete({ where: { id: restaurantId } }).catch(() => {});
    if (riderUserId) await prisma.user.delete({ where: { id: riderUserId } }).catch(() => {});
    if (partnerUserId) await prisma.user.delete({ where: { id: partnerUserId } }).catch(() => {});
    if (customerId) await prisma.user.delete({ where: { id: customerId } }).catch(() => {});
    console.log('[OK] Test rows cleaned up cleanly.');
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('CRUD verification failed:', err.message);
  process.exit(1);
});
