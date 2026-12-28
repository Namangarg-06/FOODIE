import { PrismaClient, UserRole, ApprovalStatus, CouponType, VenueType, SubscriptionDuration } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding DINE FAST (Indore, Madhya Pradesh)...");

  await prisma.platformConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      ordersEnabled: true,
      bannerMessage: "Welcome to DINE FAST Indore! Use code DINE50 for ₹50 OFF above ₹199.",
      defaultCommission: 18,
      deliveryFee: 29,
      platformFee: 6,
      gstPercent: 5,
      riderBaseEarning: 30,
      referralBonusPts: 100,
      loyaltyPointValue: 0.5,
    },
  });

  const city = await prisma.city.upsert({
    where: { name: "Indore" },
    update: {},
    create: { name: "Indore", state: "Madhya Pradesh", isActive: true },
  });

  const zoneVijay = await prisma.deliveryZone.upsert({
    where: { cityId_name: { cityId: city.id, name: "Vijay Nagar" } },
    update: {},
    create: {
      cityId: city.id,
      name: "Vijay Nagar",
      pincode: "452010",
      centerLat: 22.7533,
      centerLng: 75.8937,
      radiusKm: 6.0,
      deliveryFee: 29,
      minOrder: 99,
      isActive: true,
    },
  });

  const zonePalasia = await prisma.deliveryZone.upsert({
    where: { cityId_name: { cityId: city.id, name: "Palasia" } },
    update: {},
    create: {
      cityId: city.id,
      name: "Palasia",
      pincode: "452001",
      centerLat: 22.7244,
      centerLng: 75.8839,
      radiusKm: 5.5,
      deliveryFee: 29,
      minOrder: 99,
      isActive: true,
    },
  });

  const zoneBhawar = await prisma.deliveryZone.upsert({
    where: { cityId_name: { cityId: city.id, name: "Bhawarkua" } },
    update: {},
    create: {
      cityId: city.id,
      name: "Bhawarkua",
      pincode: "452001",
      centerLat: 22.6924,
      centerLng: 75.8676,
      radiusKm: 5.0,
      deliveryFee: 25,
      minOrder: 79,
      isActive: true,
    },
  });

  const adminPass = await bcrypt.hash("Admin@123", 10);
  const partnerPass = await bcrypt.hash("Partner@123", 10);
  const riderPass = await bcrypt.hash("Rider@123", 10);
  const custPass = await bcrypt.hash("Customer@123", 10);

  const admin = await prisma.user.upsert({
    where: { phone: "+919999000001" },
    update: {},
    create: {
      name: "DINE FAST Super Admin",
      email: "admin@dinefast.in",
      phone: "+919999000001",
      passwordHash: adminPass,
      role: UserRole.ADMIN,
      referralCode: "DFADMIN01",
    },
  });

  const partner = await prisma.user.upsert({
    where: { phone: "+919999000002" },
    update: {},
    create: {
      name: "Rajesh Agrawal",
      email: "partner@dinefast.in",
      phone: "+919999000002",
      passwordHash: partnerPass,
      role: UserRole.RESTAURANT_OWNER,
      referralCode: "DFPART02",
    },
  });

  const riderUser = await prisma.user.upsert({
    where: { phone: "+919999000003" },
    update: {},
    create: {
      name: "Vikram Rathore",
      email: "rider@dinefast.in",
      phone: "+919999000003",
      passwordHash: riderPass,
      role: UserRole.DELIVERY_PARTNER,
      referralCode: "DFRIDE03",
    },
  });

  await prisma.deliveryPartner.upsert({
    where: { userId: riderUser.id },
    update: {},
    create: {
      userId: riderUser.id,
      vehicleType: "SCOOTER",
      vehicleNumber: "MP09AB4521",
      licenseNumber: "MP0920200012345",
      approvalStatus: ApprovalStatus.APPROVED,
      isOnline: true,
      currentLat: 22.7525,
      currentLng: 75.8921,
      lastSeenAt: new Date(),
    },
  });

  const customer = await prisma.user.upsert({
    where: { phone: "+919999000004" },
    update: {},
    create: {
      name: "Aarav Sharma",
      email: "customer@dinefast.in",
      phone: "+919999000004",
      passwordHash: custPass,
      role: UserRole.CUSTOMER,
      referralCode: "DFAARAV04",
      rewardPoints: 150,
    },
  });

  const existingAddr = await prisma.address.findFirst({ where: { userId: customer.id } });
  if (!existingAddr) {
    await prisma.address.create({
      data: {
        userId: customer.id,
        label: "Home",
        addressLine: "Flat 302, Scheme 54, Vijay Nagar",
        landmark: "Near Meghdoot Garden",
        area: "Vijay Nagar",
        city: "Indore",
        pincode: "452010",
        lat: 22.7545,
        lng: 75.8952,
        isDefault: true,
      },
    });
  }

  // Categories
  const categories = [
    { name: "Biryani", slug: "biryani", emoji: "🍚", sortOrder: 1 },
    { name: "Pizza", slug: "pizza", emoji: "🍕", sortOrder: 2 },
    { name: "Burgers", slug: "burgers", emoji: "🍔", sortOrder: 3 },
    { name: "North Indian", slug: "north-indian", emoji: "🍛", sortOrder: 4 },
    { name: "South Indian", slug: "south-indian", emoji: "🥞", sortOrder: 5 },
    { name: "Chinese", slug: "chinese", emoji: "🍜", sortOrder: 6 },
    { name: "Desserts", slug: "desserts", emoji: "🍰", sortOrder: 7 },
    { name: "Beverages", slug: "beverages", emoji: "🧋", sortOrder: 8 },
  ];
  for (const cat of categories) {
    await prisma.foodCategory.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
  }

  // Banners
  const bannerCount = await prisma.banner.count();
  if (bannerCount === 0) {
    await prisma.banner.createMany({
      data: [
        {
          title: "Flat ₹50 OFF on First Order",
          subtitle: "Use code DINE50 on orders ₹199+",
          ctaText: "Order Now",
          couponCode: "DINE50",
          sortOrder: 1,
        },
        {
          title: "Free Delivery Across Indore",
          subtitle: "Vijay Nagar, Palasia & Bhawarkua",
          ctaText: "Claim Offer",
          couponCode: "FREEDEL",
          sortOrder: 2,
        },
      ],
    });
  }

  // Coupons
  const coupons = [
    { code: "DINE50", title: "FLAT ₹50 OFF", description: "Orders above ₹199", type: CouponType.FLAT, value: 50, minOrder: 199 },
    { code: "FREEDEL", title: "FREE DELIVERY", description: "Zero delivery charge", type: CouponType.FREE_DELIVERY, value: 0, minOrder: 149 },
    { code: "DINE20", title: "20% OFF up to ₹100", description: "All Indore kitchens", type: CouponType.PERCENT, value: 20, minOrder: 199, maxDiscount: 100 },
  ];
  for (const c of coupons) {
    await prisma.coupon.upsert({ where: { code: c.code }, update: {}, create: c });
  }

  // Seed Restaurant 1 — Indore Spice Hub
  const rest1 = await prisma.restaurant.upsert({
    where: { slug: "indore-spice-hub" },
    update: {},
    create: {
      ownerId: partner.id,
      zoneId: zoneVijay.id,
      name: "Indore Spice Hub",
      slug: "indore-spice-hub",
      description: "Authentic Malwa & North Indian curries, biryanis, and breads.",
      cuisines: ["North Indian", "Biryani", "Chinese"],
      isPureVeg: false,
      address: "Plot 14, Scheme 54, AB Road",
      area: "Vijay Nagar",
      city: "Indore",
      lat: 22.7533,
      lng: 75.8937,
      phone: "+919826000011",
      fssaiNumber: "21424000000123",
      openingTime: "10:00",
      closingTime: "23:30",
      isOpen: true,
      prepTimeMins: 25,
      costForTwo: 450,
      minOrder: 120,
      commissionRate: 18,
      approvalStatus: ApprovalStatus.APPROVED,
    },
  });

  const rest1Cats = await prisma.menuCategory.findMany({ where: { restaurantId: rest1.id } });
  if (rest1Cats.length === 0) {
    const cBiryani = await prisma.menuCategory.create({
      data: { restaurantId: rest1.id, name: "Biryani & Rice", sortOrder: 1 },
    });
    const cMain = await prisma.menuCategory.create({
      data: { restaurantId: rest1.id, name: "Main Course", sortOrder: 2 },
    });

    const item1 = await prisma.menuItem.create({
      data: {
        restaurantId: rest1.id,
        categoryId: cBiryani.id,
        name: "Hyderabadi Paneer Dum Biryani",
        description: "Slow-cooked aromatic basmati layered with marinated paneer & saffron.",
        price: 229,
        discountPrice: 199,
        isVeg: true,
        isBestseller: true,
      },
    });
    await prisma.menuVariant.createMany({
      data: [
        { menuItemId: item1.id, name: "Half (Serves 1)", priceDelta: 0, isDefault: true },
        { menuItemId: item1.id, name: "Full (Serves 2)", priceDelta: 120 },
      ],
    });
    await prisma.menuAddon.createMany({
      data: [
        { menuItemId: item1.id, name: "Extra Raita", price: 35, isVeg: true },
        { menuItemId: item1.id, name: "Mirchi ka Salan", price: 40, isVeg: true },
      ],
    });

    await prisma.menuItem.create({
      data: {
        restaurantId: rest1.id,
        categoryId: cBiryani.id,
        name: "Royal Chicken Dum Biryani",
        description: "Tender chicken pieces sealed in spiced basmati rice with mint.",
        price: 279,
        isVeg: false,
        isBestseller: true,
      },
    });

    await prisma.menuItem.create({
      data: {
        restaurantId: rest1.id,
        categoryId: cMain.id,
        name: "Dal Makhani & 2 Butter Naan",
        description: "24-hour slow-simmered black lentils with tandoor naan.",
        price: 249,
        isVeg: true,
      },
    });
  }

  // Seed Restaurant 2 — Oven & Crust Pizzeria
  const rest2 = await prisma.restaurant.upsert({
    where: { slug: "oven-and-crust-pizzeria" },
    update: {},
    create: {
      ownerId: partner.id,
      zoneId: zonePalasia.id,
      name: "Oven & Crust Pizzeria",
      slug: "oven-and-crust-pizzeria",
      description: "Wood-fired sourdough pizzas, cheesy garlic breads & cold beverages.",
      cuisines: ["Pizza", "Burgers", "Beverages", "Desserts"],
      isPureVeg: true,
      address: "22 New Palasia Main Road",
      area: "Palasia",
      city: "Indore",
      lat: 22.7244,
      lng: 75.8839,
      phone: "+919826000022",
      fssaiNumber: "21424000000456",
      openingTime: "11:00",
      closingTime: "23:59",
      isOpen: true,
      prepTimeMins: 22,
      costForTwo: 500,
      minOrder: 149,
      commissionRate: 18,
      approvalStatus: ApprovalStatus.APPROVED,
    },
  });

  const rest2Cats = await prisma.menuCategory.findMany({ where: { restaurantId: rest2.id } });
  if (rest2Cats.length === 0) {
    const cPizza = await prisma.menuCategory.create({
      data: { restaurantId: rest2.id, name: "Wood-Fired Pizzas", sortOrder: 1 },
    });
    const cDrinks = await prisma.menuCategory.create({
      data: { restaurantId: rest2.id, name: "Drinks & Desserts", sortOrder: 2 },
    });
    const pizza = await prisma.menuItem.create({
      data: {
        restaurantId: rest2.id,
        categoryId: cPizza.id,
        name: "Margherita Classic Pizza",
        description: "San Marzano tomato sauce, fresh mozzarella & basil leaves.",
        price: 219,
        isVeg: true,
        isBestseller: true,
      },
    });
    await prisma.menuVariant.createMany({
      data: [
        { menuItemId: pizza.id, name: "Regular (7 inch)", priceDelta: 0, isDefault: true },
        { menuItemId: pizza.id, name: "Medium (10 inch)", priceDelta: 110 },
        { menuItemId: pizza.id, name: "Large (12 inch)", priceDelta: 210 },
      ],
    });
    await prisma.menuAddon.createMany({
      data: [
        { menuItemId: pizza.id, name: "Extra Cheese Burst", price: 65, isVeg: true },
        { menuItemId: pizza.id, name: "Jalapenos & Olives", price: 45, isVeg: true },
      ],
    });
    await prisma.menuItem.create({
      data: {
        restaurantId: rest2.id,
        categoryId: cDrinks.id,
        name: "Classic Cold Coffee",
        description: "Chilled espresso blended with cream and cocoa dust.",
        price: 119,
        isVeg: true,
      },
    });
    await prisma.menuItem.create({
      data: {
        restaurantId: rest2.id,
        categoryId: cDrinks.id,
        name: "Choco Lava Cake",
        description: "Warm Belgian chocolate cake with molten core.",
        price: 109,
        isVeg: true,
        isBestseller: true,
      },
    });
  }

  // CAFE — Roast & Brew Cafe
  const cafe1 = await prisma.restaurant.upsert({
    where: { slug: "roast-and-brew-cafe" },
    update: { venueType: VenueType.CAFE },
    create: {
      ownerId: partner.id,
      zoneId: zoneVijay.id,
      name: "Roast & Brew Cafe",
      slug: "roast-and-brew-cafe",
      venueType: VenueType.CAFE,
      description: "Artisan coffees, grilled sandwiches & bakery desserts in Vijay Nagar.",
      cuisines: ["Beverages", "Burgers", "Desserts"],
      isPureVeg: true,
      address: "Scheme 78, Vijay Nagar",
      area: "Vijay Nagar",
      city: "Indore",
      lat: 22.758,
      lng: 75.896,
      phone: "+919826000033",
      fssaiNumber: "21424000000789",
      isOpen: true,
      prepTimeMins: 18,
      costForTwo: 350,
      minOrder: 99,
      approvalStatus: ApprovalStatus.APPROVED,
    },
  });
  if ((await prisma.menuCategory.count({ where: { restaurantId: cafe1.id } })) === 0) {
    const c = await prisma.menuCategory.create({ data: { restaurantId: cafe1.id, name: "Coffee & Bites" } });
    await prisma.menuItem.createMany({
      data: [
        { restaurantId: cafe1.id, categoryId: c.id, name: "Hazelnut Cold Coffee", description: "Rich espresso with roasted hazelnut syrup.", price: 149, isVeg: true, isBestseller: true },
        { restaurantId: cafe1.id, categoryId: c.id, name: "Paneer Tikka Sandwich", description: "Grilled sourdough with smoky paneer.", price: 169, isVeg: true },
      ],
    });
  }

  // HOTEL — The Malwa Grand Hotel
  const hotel1 = await prisma.restaurant.upsert({
    where: { slug: "the-malwa-grand-hotel" },
    update: { venueType: VenueType.HOTEL },
    create: {
      ownerId: partner.id,
      zoneId: zonePalasia.id,
      name: "The Malwa Grand Hotel",
      slug: "the-malwa-grand-hotel",
      venueType: VenueType.HOTEL,
      description: "Fine-dining hotel kitchen serving royal North Indian & Chinese platters.",
      cuisines: ["North Indian", "Chinese", "Biryani"],
      isPureVeg: false,
      address: "MG Road, Palasia",
      area: "Palasia",
      city: "Indore",
      lat: 22.725,
      lng: 75.881,
      phone: "+919826000044",
      fssaiNumber: "21424000000811",
      isOpen: true,
      prepTimeMins: 32,
      costForTwo: 800,
      minOrder: 199,
      approvalStatus: ApprovalStatus.APPROVED,
    },
  });
  if ((await prisma.menuCategory.count({ where: { restaurantId: hotel1.id } })) === 0) {
    const c = await prisma.menuCategory.create({ data: { restaurantId: hotel1.id, name: "Royal Signature" } });
    await prisma.menuItem.createMany({
      data: [
        { restaurantId: hotel1.id, categoryId: c.id, name: "Grand Maharaja Veg Thali", description: "Paneer lababdar, dal makhani, jeera rice, 2 naan, sweet.", price: 329, isVeg: true, isBestseller: true },
        { restaurantId: hotel1.id, categoryId: c.id, name: "Schezwan Hakka Noodles", description: "Wok-tossed noodles with crisp vegetables.", price: 219, isVeg: true },
      ],
    });
  }

  // TIFFIN — Maa Annapurna Tiffin Service
  const tiffin1 = await prisma.restaurant.upsert({
    where: { slug: "maa-annapurna-tiffin" },
    update: { venueType: VenueType.TIFFIN },
    create: {
      ownerId: partner.id,
      zoneId: zoneBhawar.id,
      name: "Maa Annapurna Tiffin Service",
      slug: "maa-annapurna-tiffin",
      venueType: VenueType.TIFFIN,
      description: "Homely low-oil daily dabbas for students & office professionals.",
      cuisines: ["North Indian", "South Indian"],
      isPureVeg: true,
      address: "Tower Square, Bhawarkua",
      area: "Bhawarkua",
      city: "Indore",
      lat: 22.694,
      lng: 75.869,
      phone: "+919826000055",
      fssaiNumber: "21424000000901",
      isOpen: true,
      prepTimeMins: 25,
      costForTwo: 180,
      minOrder: 79,
      approvalStatus: ApprovalStatus.APPROVED,
    },
  });
  if ((await prisma.menuCategory.count({ where: { restaurantId: tiffin1.id } })) === 0) {
    const c = await prisma.menuCategory.create({ data: { restaurantId: tiffin1.id, name: "Single Tiffins" } });
    await prisma.menuItem.create({
      data: { restaurantId: tiffin1.id, categoryId: c.id, name: "Deluxe Home Lunch Tiffin", description: "4 phulka, dal, seasonal sabzi, rice & salad.", price: 95, isVeg: true, isBestseller: true },
    });
  }
  if ((await prisma.mealPlan.count({ where: { restaurantId: tiffin1.id } })) === 0) {
    await prisma.mealPlan.createMany({
      data: [
        { restaurantId: tiffin1.id, name: "Monthly Lunch Tiffin Plan", description: "26 home-style lunches/month • Skip anytime", duration: SubscriptionDuration.MONTHLY, mealSlot: "LUNCH", totalMeals: 26, price: 2499, isVeg: true },
        { restaurantId: tiffin1.id, name: "Yearly Lunch Saver Plan", description: "312 lunches/year • Best value for office/students", duration: SubscriptionDuration.YEARLY, mealSlot: "LUNCH", totalMeals: 312, price: 24999, isVeg: true },
      ],
    });
  }

  // MESS — Bhawarkua Student Mess
  const mess1 = await prisma.restaurant.upsert({
    where: { slug: "bhawarkua-student-mess" },
    update: { venueType: VenueType.MESS },
    create: {
      ownerId: partner.id,
      zoneId: zoneBhawar.id,
      name: "Bhawarkua Student Mess",
      slug: "bhawarkua-student-mess",
      venueType: VenueType.MESS,
      description: "Pocket-friendly rotating lunch & dinner menu for hostel/PG students.",
      cuisines: ["North Indian"],
      isPureVeg: true,
      address: "Bholaram Ustad Marg, Bhawarkua",
      area: "Bhawarkua",
      city: "Indore",
      lat: 22.691,
      lng: 75.867,
      phone: "+919826000066",
      fssaiNumber: "21424000000902",
      isOpen: true,
      prepTimeMins: 25,
      costForTwo: 160,
      minOrder: 69,
      approvalStatus: ApprovalStatus.APPROVED,
    },
  });
  if ((await prisma.menuCategory.count({ where: { restaurantId: mess1.id } })) === 0) {
    const c = await prisma.menuCategory.create({ data: { restaurantId: mess1.id, name: "Mess Thalis" } });
    await prisma.menuItem.create({
      data: { restaurantId: mess1.id, categoryId: c.id, name: "Student Full Meal Thali", description: "5 roti, dal tadka, sabzi, rice & pickle.", price: 79, isVeg: true, isBestseller: true },
    });
  }
  if ((await prisma.mealPlan.count({ where: { restaurantId: mess1.id } })) === 0) {
    await prisma.mealPlan.createMany({
      data: [
        { restaurantId: mess1.id, name: "Monthly Mess (Lunch + Dinner)", description: "52 wholesome meals/month", duration: SubscriptionDuration.MONTHLY, mealSlot: "BOTH", totalMeals: 52, price: 3299, isVeg: true },
        { restaurantId: mess1.id, name: "Yearly Mess Pass (Lunch + Dinner)", description: "624 meals/year • Massive student discount", duration: SubscriptionDuration.YEARLY, mealSlot: "BOTH", totalMeals: 624, price: 32999, isVeg: true },
      ],
    });
  }

  // CLOUD_KITCHEN — BowlBox Cloud Kitchen
  const cloud1 = await prisma.restaurant.upsert({
    where: { slug: "bowlbox-cloud-kitchen" },
    update: { venueType: VenueType.CLOUD_KITCHEN },
    create: {
      ownerId: partner.id,
      zoneId: zoneVijay.id,
      name: "BowlBox Cloud Kitchen",
      slug: "bowlbox-cloud-kitchen",
      venueType: VenueType.CLOUD_KITCHEN,
      description: "Protein-packed rice bowls, rolls & monthly office lunch boxes.",
      cuisines: ["North Indian", "Chinese", "Biryani"],
      isPureVeg: false,
      address: "Scheme 54, Vijay Nagar",
      area: "Vijay Nagar",
      city: "Indore",
      lat: 22.752,
      lng: 75.894,
      phone: "+919826000077",
      fssaiNumber: "21424000000903",
      isOpen: true,
      prepTimeMins: 20,
      costForTwo: 320,
      minOrder: 99,
      approvalStatus: ApprovalStatus.APPROVED,
    },
  });
  if ((await prisma.menuCategory.count({ where: { restaurantId: cloud1.id } })) === 0) {
    const c = await prisma.menuCategory.create({ data: { restaurantId: cloud1.id, name: "Power Bowls" } });
    await prisma.menuItem.createMany({
      data: [
        { restaurantId: cloud1.id, categoryId: c.id, name: "Paneer Makhani Rice Bowl", description: "Creamy paneer gravy over fragrant jeera rice.", price: 179, isVeg: true, isBestseller: true },
        { restaurantId: cloud1.id, categoryId: c.id, name: "Grilled Chicken Herb Bowl", description: "High-protein bowl with tossed veggies.", price: 219, isVeg: false },
      ],
    });
  }
  if ((await prisma.mealPlan.count({ where: { restaurantId: cloud1.id } })) === 0) {
    await prisma.mealPlan.createMany({
      data: [
        { restaurantId: cloud1.id, name: "Monthly Cloud Kitchen Lunch Box", description: "26 gourmet bowls/month • Rotating chef menu", duration: SubscriptionDuration.MONTHLY, mealSlot: "LUNCH", totalMeals: 26, price: 3999, isVeg: true },
        { restaurantId: cloud1.id, name: "Yearly Cloud Kitchen Subscription", description: "312 gourmet bowls/year • Save ₹8,000+", duration: SubscriptionDuration.YEARLY, mealSlot: "LUNCH", totalMeals: 312, price: 39999, isVeg: true },
      ],
    });
  }

  console.log(`Seed complete! Admin=${admin.email}, Partner=${partner.email}, Rider=${riderUser.email}, Customer=${customer.email}`);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
