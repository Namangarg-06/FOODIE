/**
 * BiteRoute — DEVELOPMENT-ONLY Seed Script
 *
 * Clearly labeled synthetic sample data for local development & API testing.
 * NEVER run this script against a production database!
 */
import { PrismaClient, UserRole, ApprovalStatus, RestaurantType, FoodType, MealSlot, SubscriptionDurationType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run development seed script in production!');
  }

  console.log('Seeding BiteRoute development data...');

  const devPasswordHash = await bcrypt.hash('DevOnly@12345', 12);

  // 1. Platform Admin (local dev only)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@biteroute.local' },
    update: {},
    create: {
      fullName: 'BiteRoute Dev Admin',
      email: 'admin@biteroute.local',
      passwordHash: devPasswordHash,
      role: UserRole.ADMIN,
      isVerified: true,
    },
  });

  // 2. Sample Restaurant Partner
  const partnerUser = await prisma.user.upsert({
    where: { email: 'partner@biteroute.local' },
    update: {},
    create: {
      fullName: 'Dev Kitchen Partner',
      email: 'partner@biteroute.local',
      passwordHash: devPasswordHash,
      role: UserRole.RESTAURANT_PARTNER,
      isVerified: true,
    },
  });

  const partner = await prisma.restaurantPartner.upsert({
    where: { userId: partnerUser.id },
    update: {},
    create: {
      userId: partnerUser.id,
      businessName: 'Demo Spice Kitchen Group',
      approvalStatus: ApprovalStatus.APPROVED,
      verifiedAt: new Date(),
    },
  });

  // 3. Sample Restaurant + Branch + Category + Menu Item
  const restaurant = await prisma.restaurant.upsert({
    where: { slug: 'demo-spice-courtyard' },
    update: {},
    create: {
      partnerId: partner.id,
      name: 'Demo Spice Courtyard',
      slug: 'demo-spice-courtyard',
      restaurantType: RestaurantType.RESTAURANT,
      description: 'Local development sample restaurant.',
      approvalStatus: ApprovalStatus.APPROVED,
      isPureVeg: false,
      prepTimeMins: 25,
    },
  });

  const existingBranch = await prisma.restaurantBranch.findFirst({
    where: { restaurantId: restaurant.id, isPrimary: true },
  });
  if (!existingBranch) {
    await prisma.restaurantBranch.create({
      data: {
        restaurantId: restaurant.id,
        branchName: 'Central Dev Branch',
        addressLine: '100 Sample Street',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        latitude: 12.971599,
        longitude: 77.594566,
        deliveryRadiusKm: 6.0,
        opensAt: '09:00',
        closesAt: '23:00',
        isOpen: true,
        isPrimary: true,
      },
    });
  }

  const category = await prisma.foodCategory.upsert({
    where: {
      restaurantId_slug: {
        restaurantId: restaurant.id,
        slug: 'signature-bowls',
      },
    },
    update: {},
    create: {
      restaurantId: restaurant.id,
      name: 'Signature Bowls',
      slug: 'signature-bowls',
      sortOrder: 1,
    },
  });

  const existingItem = await prisma.menuItem.findFirst({
    where: { restaurantId: restaurant.id, name: 'Paneer Tikka Bowl (Sample)' },
  });
  if (!existingItem) {
    await prisma.menuItem.create({
      data: {
        restaurantId: restaurant.id,
        categoryId: category.id,
        name: 'Paneer Tikka Bowl (Sample)',
        description: 'Sample dish for local testing.',
        basePrice: 249.0,
        foodType: FoodType.VEG,
        isRecommended: true,
      },
    });
  }

  // 4. Sample Mess / Tiffin Provider + Meal Plan + Subscription Plans
  const tiffin = await prisma.messTiffinProvider.upsert({
    where: { slug: 'demo-ghar-tiffin' },
    update: {},
    create: {
      partnerId: partner.id,
      name: 'Demo Ghar Tiffin',
      slug: 'demo-ghar-tiffin',
      description: 'Local development sample mess & tiffin service.',
      isPureVeg: true,
      addressLine: '200 Sample Lane',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560001',
      latitude: 12.975,
      longitude: 77.598,
      deliveryRadiusKm: 5.0,
      approvalStatus: ApprovalStatus.APPROVED,
    },
  });

  const existingMealPlan = await prisma.mealPlan.findFirst({
    where: { providerId: tiffin.id, name: 'Veg Lunch Thali Plan (Sample)' },
  });
  if (!existingMealPlan) {
    const mealPlan = await prisma.mealPlan.create({
      data: {
        providerId: tiffin.id,
        name: 'Veg Lunch Thali Plan (Sample)',
        description: 'Homestyle lunch with dal, sabzi, 3 rotis, rice & salad.',
        foodType: FoodType.VEG,
        mealSlots: [MealSlot.LUNCH],
        baseDailyPrice: 120.0,
      },
    });

    await prisma.subscriptionPlan.createMany({
      data: [
        {
          providerId: tiffin.id,
          mealPlanId: mealPlan.id,
          name: 'Weekly Veg Lunch (6 Days)',
          durationType: SubscriptionDurationType.WEEKLY,
          durationDays: 6,
          price: 699.0,
          maxSkipMeals: 1,
          skipCutoffMinutes: 180,
          deliveryDaysOfWeek: [1, 2, 3, 4, 5, 6],
        },
        {
          providerId: tiffin.id,
          mealPlanId: mealPlan.id,
          name: 'Monthly Veg Lunch (26 Days)',
          durationType: SubscriptionDurationType.MONTHLY,
          durationDays: 26,
          price: 2799.0,
          maxSkipMeals: 5,
          skipCutoffMinutes: 180,
          deliveryDaysOfWeek: [1, 2, 3, 4, 5, 6],
        },
      ],
    });
  }

  console.log('Seed complete. Dev admin:', admin.email);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
