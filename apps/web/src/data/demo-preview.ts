// DEMO PREVIEW CATALOG ONLY — NOT real production restaurants, ratings, or orders.
// Replace with live NestJS API data (http://localhost:4000/v1/restaurants & /v1/subscriptions)
// once PostgreSQL + Docker/Cloud DB are running.

export type ListingCategory = "RESTAURANT" | "CAFE" | "CLOUD_KITCHEN" | "MESS_TIFFIN";

export interface DemoMenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  isVeg: boolean;
  badge?: string;
}

export interface DemoPlan {
  id: string;
  name: string;
  duration: "WEEKLY" | "MONTHLY";
  meals: string;
  price: number;
  skipPolicy: string;
}

export interface DemoListing {
  id: string;
  name: string;
  category: ListingCategory;
  zone: "Vijay Nagar" | "Bhawarkua";
  cuisines: string[];
  isPureVeg: boolean;
  etaMins: number;
  minOrder: number;
  tagline: string;
  accentBg: string;
  emoji: string;
  items: DemoMenuItem[];
  plans?: DemoPlan[];
}

export const DEMO_LISTINGS: DemoListing[] = [
  {
    id: "demo-cafe-1",
    name: "Sample Roast & Bite Cafe",
    category: "CAFE",
    zone: "Vijay Nagar",
    cuisines: ["Cafe", "Coffee", "Sandwiches"],
    isPureVeg: true,
    etaMins: 25,
    minOrder: 99,
    tagline: "Artisan coffee, grilled sandwiches & evening bites (Demo Preview)",
    accentBg: "from-amber-100 to-orange-50",
    emoji: "☕",
    items: [
      { id: "c1-1", name: "Cold Coffee (Classic)", description: "Chilled espresso blend with creamy milk", price: 120, isVeg: true, badge: "Popular" },
      { id: "c1-2", name: "Paneer Tikka Grilled Sandwich", description: "Smoky paneer, mint chutney, toasted sourdough", price: 165, isVeg: true },
      { id: "c1-3", name: "Peri Peri Fries", description: "Crisp fries tossed in house spice mix", price: 110, isVeg: true },
    ],
  },
  {
    id: "demo-rest-1",
    name: "Sample Malwa Rasoi",
    category: "RESTAURANT",
    zone: "Vijay Nagar",
    cuisines: ["North Indian", "Thali", "Poha"],
    isPureVeg: true,
    etaMins: 30,
    minOrder: 120,
    tagline: "Everyday home-style Indian thalis & snacks (Demo Preview)",
    accentBg: "from-emerald-100 to-teal-50",
    emoji: "🍛",
    items: [
      { id: "r1-1", name: "Deluxe Veg Thali", description: "Dal fry, seasonal sabzi, 4 butter roti, jeera rice, salad", price: 199, isVeg: true, badge: "Bestseller" },
      { id: "r1-2", name: "Indori Poha Combo", description: "Poha with sev, jeeravan, jalebi & masala chai", price: 95, isVeg: true },
      { id: "r1-3", name: "Dal Tadka & Jeera Rice", description: "Comforting yellow dal with fragrant basmati", price: 155, isVeg: true },
    ],
  },
  {
    id: "demo-cloud-1",
    name: "Sample Bowl & Roll Kitchen",
    category: "CLOUD_KITCHEN",
    zone: "Vijay Nagar",
    cuisines: ["Rolls", "Rice Bowls", "Biryani"],
    isPureVeg: false,
    etaMins: 28,
    minOrder: 129,
    tagline: "Fast-prep office lunch bowls & Kathi rolls (Demo Preview)",
    accentBg: "from-teal-100 to-cyan-50",
    emoji: "🥡",
    items: [
      { id: "k1-1", name: "Paneer Makhani Rice Bowl", description: "Rich tomato gravy over jeera rice", price: 189, isVeg: true, badge: "Popular" },
      { id: "k1-2", name: "Hyderabadi Veg Biryani", description: "Slow-cooked spiced rice with raita", price: 195, isVeg: true },
      { id: "k1-3", name: "Smoked Chicken Roll", description: "Flaky paratha wrap with spiced chicken", price: 169, isVeg: false },
    ],
  },
  {
    id: "demo-mess-1",
    name: "Sample Annapurna Student Mess",
    category: "MESS_TIFFIN",
    zone: "Bhawarkua",
    cuisines: ["Mess", "Home-Style", "Daily Tiffin"],
    isPureVeg: true,
    etaMins: 30,
    minOrder: 79,
    tagline: "Daily rotating lunch & dinner menu for hostel/PG students (Demo Preview)",
    accentBg: "from-emerald-100 to-lime-50",
    emoji: "🍱",
    items: [
      { id: "m1-1", name: "Single Trial Lunch Tiffin", description: "4 roti, dal, sabzi, rice, pickle", price: 89, isVeg: true, badge: "Trial" },
      { id: "m1-2", name: "Special Sunday Feast Box", description: "Paneer butter masala, pulao, 2 naan, sweet", price: 149, isVeg: true },
    ],
    plans: [
      { id: "p1-w", name: "Weekly Lunch Plan (6 Days)", duration: "WEEKLY", meals: "6 Lunches", price: 480, skipPolicy: "Skip up to 1 meal (3h cutoff)" },
      { id: "p1-m", name: "Monthly Lunch + Dinner Plan", duration: "MONTHLY", meals: "52 Meals", price: 3699, skipPolicy: "Pause up to 7 days • Skip cutoff 3h" },
    ],
  },
  {
    id: "demo-tiffin-2",
    name: "Sample Office Dabba Service",
    category: "MESS_TIFFIN",
    zone: "Vijay Nagar",
    cuisines: ["Tiffin", "Office Lunch", "Low-Oil"],
    isPureVeg: true,
    etaMins: 32,
    minOrder: 99,
    tagline: "Punctual weekday office lunch boxes (Demo Preview)",
    accentBg: "from-amber-100 to-yellow-50",
    emoji: "📦",
    items: [
      { id: "t2-1", name: "Weekday Executive Tiffin", description: "Whole-wheat roti, dry sabzi, dal, curd, salad", price: 120, isVeg: true, badge: "Popular" },
    ],
    plans: [
      { id: "p2-w", name: "5-Day Office Lunch Pack", duration: "WEEKLY", meals: "5 Lunches", price: 549, skipPolicy: "Skip before 9:30 AM" },
      { id: "p2-m", name: "22-Day Monthly Office Plan", duration: "MONTHLY", meals: "22 Lunches", price: 2199, skipPolicy: "Pause anytime for travel" },
    ],
  },
  {
    id: "demo-cafe-2",
    name: "Sample Campus Chai & Snacks",
    category: "CAFE",
    zone: "Bhawarkua",
    cuisines: ["Tea", "Maggi", "Fast Food"],
    isPureVeg: true,
    etaMins: 20,
    minOrder: 79,
    tagline: "Late-study chai, Maggi & pocket-friendly combos (Demo Preview)",
    accentBg: "from-orange-100 to-amber-50",
    emoji: "🫖",
    items: [
      { id: "c2-1", name: "Kulhad Masala Chai (2 Cups)", description: "Fresh ginger & cardamom brewed tea", price: 50, isVeg: true, badge: "Bestseller" },
      { id: "c2-2", name: "Cheese Butter Maggi", description: "Hot masala noodles topped with melted cheese", price: 85, isVeg: true },
      { id: "c2-3", name: "Bun Maska", description: "Soft toasted bun with whipped butter", price: 45, isVeg: true },
    ],
  },
];

export const CATEGORY_LABELS: Record<ListingCategory | "ALL", string> = {
  ALL: "All",
  RESTAURANT: "Restaurants",
  CAFE: "Cafes",
  CLOUD_KITCHEN: "Cloud Kitchens",
  MESS_TIFFIN: "Mess & Tiffin",
};
