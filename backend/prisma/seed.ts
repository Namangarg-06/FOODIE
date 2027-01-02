import { PrismaClient, UserRole, ApprovalStatus, CouponType, VenueType, SubscriptionDuration } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding DINE FAST (Pan-India cities & Indore starter venues)...");

  await prisma.platformConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      ordersEnabled: true,
      bannerMessage: "Welcome to DINE FAST! Use code DINE50 for ₹50 OFF above ₹199.",
      defaultCommission: 0,
      deliveryFee: 29,
      platformFee: 0,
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

  // Pan-India cities & key delivery zones
  const indiaCities = [
    {
      name: "Indore",
      state: "Madhya Pradesh",
      zones: [
        { name: "AB Road", pincode: "452001", lat: 22.7196, lng: 75.8577 },
        { name: "Rajwada", pincode: "452002", lat: 22.7185, lng: 75.8551 },
        { name: "Rau", pincode: "453331", lat: 22.6335, lng: 75.8027 },
      ],
    },
    {
      name: "Mumbai",
      state: "Maharashtra",
      zones: [
        { name: "Andheri West", pincode: "400053", lat: 19.1197, lng: 72.8464 },
        { name: "Bandra", pincode: "400050", lat: 19.0596, lng: 72.8295 },
        { name: "Powai", pincode: "400076", lat: 19.1176, lng: 72.9060 },
      ],
    },
    {
      name: "Delhi",
      state: "Delhi NCR",
      zones: [
        { name: "Connaught Place", pincode: "110001", lat: 28.6315, lng: 77.2167 },
        { name: "Saket", pincode: "110017", lat: 28.5245, lng: 77.2066 },
        { name: "Rohini", pincode: "110085", lat: 28.7495, lng: 77.0565 },
      ],
    },
    {
      name: "Bengaluru",
      state: "Karnataka",
      zones: [
        { name: "Koramangala", pincode: "560034", lat: 12.9352, lng: 77.6245 },
        { name: "Indiranagar", pincode: "560038", lat: 12.9784, lng: 77.6408 },
        { name: "HSR Layout", pincode: "560102", lat: 12.9121, lng: 77.6446 },
      ],
    },
    {
      name: "Hyderabad",
      state: "Telangana",
      zones: [
        { name: "Banjara Hills", pincode: "500034", lat: 17.4156, lng: 78.4347 },
        { name: "Madhapur", pincode: "500081", lat: 17.4483, lng: 78.3915 },
        { name: "Jubilee Hills", pincode: "500033", lat: 17.4319, lng: 78.4073 },
      ],
    },
    {
      name: "Pune",
      state: "Maharashtra",
      zones: [
        { name: "Koregaon Park", pincode: "411001", lat: 18.5362, lng: 73.8939 },
        { name: "Hinjewadi", pincode: "411057", lat: 18.5913, lng: 73.7389 },
        { name: "Kothrud", pincode: "411038", lat: 18.5074, lng: 73.8077 },
      ],
    },
    {
      name: "Jaipur",
      state: "Rajasthan",
      zones: [
        { name: "Malviya Nagar", pincode: "302017", lat: 26.8549, lng: 75.8243 },
        { name: "Vaishali Nagar", pincode: "302021", lat: 26.9124, lng: 75.7430 },
        { name: "C-Scheme", pincode: "302001", lat: 26.9049, lng: 75.8007 },
      ],
    },
    {
      name: "Ahmedabad",
      state: "Gujarat",
      zones: [
        { name: "Navrangpura", pincode: "380009", lat: 23.0365, lng: 72.5611 },
        { name: "Satellite", pincode: "380015", lat: 23.0300, lng: 72.5177 },
        { name: "Prahlad Nagar", pincode: "380015", lat: 23.0120, lng: 72.5076 },
      ],
    },
    {
      name: "Bhopal",
      state: "Madhya Pradesh",
      zones: [
        { name: "MP Nagar", pincode: "462011", lat: 23.2332, lng: 77.4343 },
        { name: "Arera Colony", pincode: "462016", lat: 23.2156, lng: 77.4304 },
      ],
    },
    {
      name: "Kolkata",
      state: "West Bengal",
      zones: [
        { name: "Park Street", pincode: "700016", lat: 22.5519, lng: 88.3526 },
        { name: "Salt Lake", pincode: "700091", lat: 22.5867, lng: 88.4171 },
      ],
    },
    {
      name: "Chennai",
      state: "Tamil Nadu",
      zones: [
        { name: "T. Nagar", pincode: "600017", lat: 13.0418, lng: 80.2341 },
        { name: "Adyar", pincode: "600020", lat: 13.0012, lng: 80.2565 },
      ],
    },
    {
      name: "Lucknow",
      state: "Uttar Pradesh",
      zones: [
        { name: "Gomti Nagar", pincode: "226010", lat: 26.8467, lng: 80.9462 },
        { name: "Hazratganj", pincode: "226001", lat: 26.8467, lng: 80.9462 },
      ],
    },
    {
      name: "Chandigarh",
      state: "Chandigarh",
      zones: [
        { name: "Sector 17", pincode: "160017", lat: 30.7415, lng: 76.7821 },
        { name: "Sector 35", pincode: "160022", lat: 30.7228, lng: 76.7595 },
      ],
    },
    {
      name: "Surat",
      state: "Gujarat",
      zones: [
        { name: "Vesu", pincode: "395007", lat: 21.1418, lng: 72.7709 },
        { name: "Adajan", pincode: "395009", lat: 21.1959, lng: 72.7933 },
      ],
    },
    {
      name: "Ujjain",
      state: "Madhya Pradesh",
      zones: [
        { name: "Freeganj", pincode: "456010", lat: 23.1765, lng: 75.7885 },
        { name: "Nanakheda", pincode: "456010", lat: 23.1558, lng: 75.7894 },
      ],
    },
  ];

  for (const c of indiaCities) {
    const cityRow = await prisma.city.upsert({
      where: { name: c.name },
      update: {},
      create: { name: c.name, state: c.state, isActive: true },
    });
    for (const z of c.zones) {
      await prisma.deliveryZone.upsert({
        where: { cityId_name: { cityId: cityRow.id, name: z.name } },
        update: {},
        create: {
          cityId: cityRow.id,
          name: z.name,
          pincode: z.pincode,
          centerLat: z.lat,
          centerLng: z.lng,
          radiusKm: 6.0,
          deliveryFee: 29,
          minOrder: 99,
          isActive: true,
        },
      });
    }
  }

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

  // Categories (Exact custom Explore by Craving list — deactivates older items)
  await prisma.foodCategory.updateMany({ data: { isActive: false } });
  const categories = [
    { name: "Pizza", slug: "pizza", emoji: "🍕", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Margherita_Originale.JPG/330px-Margherita_Originale.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 1, isActive: true },
    { name: "Burger", slug: "burger", emoji: "🍔", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/92/09_Burger_King_cheeseburger_bite_in_Sweden_-_fast_food_cheeseburger_in_McDonald%27s_restaurant.jpg/330px-09_Burger_King_cheeseburger_bite_in_Sweden_-_fast_food_cheeseburger_in_McDonald%27s_restaurant.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 2, isActive: true },
    { name: "Pasta", slug: "pasta", emoji: "🍝", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2a/Uncoocked_pasta_in_white_dish.jpg/330px-Uncoocked_pasta_in_white_dish.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 3, isActive: true },
    { name: "Noodles", slug: "noodles", emoji: "🍜", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Tasty_hakka_noodles_image.jpg/330px-Tasty_hakka_noodles_image.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 4, isActive: true },
    { name: "Sandwich", slug: "sandwich", emoji: "🥪", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/Grilled_club_sandwiches_served_with_fries_on_paper_liner.jpg/330px-Grilled_club_sandwiches_served_with_fries_on_paper_liner.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 5, isActive: true },
    { name: "Momos", slug: "momos", emoji: "🥟", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/Steamed_Momos_-_KOLKATA.jpg/330px-Steamed_Momos_-_KOLKATA.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 6, isActive: true },
    { name: "Khichdi", slug: "khichdi", emoji: "🍲", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/10/Masala_Khichadi.jpg/330px-Masala_Khichadi.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 7, isActive: true },
    { name: "Roll", slug: "roll", emoji: "🌯", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a8/Chicken-kathi-roll-recipe.jpg/330px-Chicken-kathi-roll-recipe.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 8, isActive: true },
    { name: "Samosa", slug: "samosa", emoji: "🔺", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ec/Samosa_AMU%27s_canteen.jpg/330px-Samosa_AMU%27s_canteen.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 9, isActive: true },
    { name: "Kachori", slug: "kachori", emoji: "🥮", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/Kachori_MA23.jpg/330px-Kachori_MA23.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 10, isActive: true },
    { name: "Poha", slug: "poha", emoji: "🥣", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/Poha_in_the_Morning_-_Indori_Food.jpg/330px-Poha_in_the_Morning_-_Indori_Food.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 11, isActive: true },
    { name: "Biryani", slug: "biryani", emoji: "🍚", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Chicken_Hyderabadi_Biryani.JPG/330px-Chicken_Hyderabadi_Biryani.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 12, isActive: true },
    { name: "Vada Pav", slug: "vada-pav", emoji: "🥙", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5f/Aran_Vada_Pav_Mumbai.jpg/330px-Aran_Vada_Pav_Mumbai.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 13, isActive: true },
    { name: "Dosa", slug: "dosa", emoji: "🥞", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Masala_dosa_01.jpg/330px-Masala_dosa_01.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 14, isActive: true },
    { name: "Paratha", slug: "paratha", emoji: "🫓", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fc/Aloo_Paratha_North_Indian.jpg/330px-Aloo_Paratha_North_Indian.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 15, isActive: true },
    { name: "Manchurian", slug: "manchurian", emoji: "🥘", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9f/Hakka_Noodles%2C_Veg_Manchurian_PK009.jpg/330px-Hakka_Noodles%2C_Veg_Manchurian_PK009.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 16, isActive: true },
    { name: "Garlic Bread", slug: "garlic-bread", emoji: "🥖", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Garlic_bread_baguettes_2.jpg/330px-Garlic_bread_baguettes_2.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 17, isActive: true },
    { name: "Cake", slug: "cake", emoji: "🍰", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Piece_of_tiramisu_cake_on_a_white_plate_decorated_with_chocolate_sauce.jpg/330px-Piece_of_tiramisu_cake_on_a_white_plate_decorated_with_chocolate_sauce.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 18, isActive: true },
    { name: "Sweets", slug: "sweets", emoji: "🍬", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Sweets_Mithai_in_Shops_for_Diwali_and_other_Festivals_of_India.jpg/330px-Sweets_Mithai_in_Shops_for_Diwali_and_other_Festivals_of_India.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 19, isActive: true },
    { name: "Rasgulla", slug: "rasgulla", emoji: "⚪", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/RasGulla_Jaggery.jpg/330px-RasGulla_Jaggery.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 20, isActive: true },
    { name: "Jain Foods", slug: "jain-foods", emoji: "🌿", imageUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/North_Indian_Vegetarian_Thali-MB51.jpg/330px-North_Indian_Vegetarian_Thali-MB51.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail", sortOrder: 21, isActive: true },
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
