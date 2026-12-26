import type { Metadata } from "next";
import Link from "next/link";
import { BiteRouteLogo } from "@/components/BiteRouteLogo";

export const metadata: Metadata = {
  title: "BiteRoute — Your Complete Food Destination | Indore",
  description:
    "Order from FSSAI-verified local restaurants, cafes, cloud kitchens, or subscribe to flexible weekly & monthly mess & tiffin plans in Indore.",
};

const KEY_FEATURES = [
  { icon: "🛵", label: "Fast Delivery" },
  { icon: "🍽️", label: "Multiple Food Options" },
  { icon: "📍", label: "Live Tracking" },
  { icon: "🛡️", label: "Secure Payments" },
  { icon: "🏷️", label: "Great Offers" },
  { icon: "🎁", label: "Loyalty Rewards" },
  { icon: "⭐", label: "Ratings & Reviews" },
  { icon: "🎧", label: "24×7 Support" },
];

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "BiteRoute",
    url: "https://biteroute.in",
    description:
      "Local food delivery and flexible meal subscription platform launching in Indore, Madhya Pradesh.",
    areaServed: "Indore, Madhya Pradesh, India",
  };

  return (
    <div className="max-w-7xl mx-auto px-5 py-10 space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Top Hero Banner — matches mockup structure in sleek grey */}
      <section className="bg-gradient-to-br from-white via-zinc-50 to-zinc-200/70 border border-zinc-200 rounded-3xl p-7 md:p-10 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <BiteRouteLogo size={54} subtitle="Order • Enjoy • Repeat" />
            <div className="hidden sm:block h-12 w-px bg-zinc-300" />
            <div>
              <h1 className="text-2xl md:text-4xl font-extrabold text-zinc-900 tracking-tight">
                Your Complete Food Destination
              </h1>
              <p className="text-sm text-zinc-600 mt-1">
                Restaurants • Cafes • Mess • Tiffin • Home Food &amp; More —{" "}
                <strong className="text-zinc-900">Indore Pilot Launch</strong>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/explore"
              className="px-5 py-2.5 rounded-xl bg-zinc-800 text-white text-sm font-semibold hover:bg-zinc-950 transition"
            >
              Explore Food &amp; Mess →
            </Link>
            <Link
              href="/subscriptions"
              className="px-5 py-2.5 rounded-xl bg-white border border-zinc-300 text-zinc-800 text-sm font-semibold hover:bg-zinc-100 transition"
            >
              Meal Subscriptions
            </Link>
          </div>
        </div>
        <p className="mt-4 text-[11px] text-zinc-500">
          Illustrative grey-theme UI preview below — real orders, live GPS, and analytics load from the NestJS backend &amp; PostgreSQL database.
        </p>
      </section>

      {/* 4 Connected Platforms Showcase (Grey Mockup Layout) */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 items-stretch">
        {/* 1. Customer App Phone Preview */}
        <div className="xl:col-span-3 flex flex-col gap-2">
          <div className="mx-auto px-4 py-1.5 rounded-full bg-zinc-800 text-white text-xs font-semibold shadow-sm">
            Customer App
          </div>
          <div className="flex-1 bg-white border-[5px] border-zinc-800 rounded-[28px] p-3.5 shadow-md flex flex-col justify-between gap-3">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-zinc-900">📍 Indore ▾</span>
                <span className="text-zinc-500">🔔</span>
              </div>
              <div className="bg-zinc-100 border border-zinc-200 rounded-xl px-3 py-2 text-[11px] text-zinc-500">
                Search for food, restaurant, mess...
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center">
                {[
                  { i: "🍛", t: "Food" },
                  { i: "☕", t: "Cafes" },
                  { i: "🍱", t: "Mess" },
                  { i: "🏠", t: "Tiffin" },
                ].map((c) => (
                  <div key={c.t} className="space-y-1">
                    <div className="h-10 w-10 mx-auto rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center text-base">
                      {c.i}
                    </div>
                    <div className="text-[10px] font-medium text-zinc-700">{c.t}</div>
                  </div>
                ))}
              </div>
              <div className="bg-gradient-to-r from-zinc-800 to-zinc-600 text-white rounded-2xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-zinc-200">
                  Pilot Offer Preview
                </div>
                <div className="font-extrabold text-base leading-snug mt-0.5">
                  Fresh Meals &amp; Daily Tiffins
                </div>
                <Link
                  href="/explore"
                  className="inline-block mt-2 px-3 py-1 rounded-lg bg-white text-zinc-900 text-[10px] font-bold"
                >
                  Order Now →
                </Link>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-[11px] font-bold text-zinc-900">
                  <span>Top Categories</span>
                  <Link href="/explore" className="text-zinc-500 font-semibold">
                    See All →
                  </Link>
                </div>
                <div className="border border-zinc-200 rounded-xl p-2 flex items-center justify-between text-[11px]">
                  <div>
                    <div className="font-bold text-zinc-900">Local Restaurants</div>
                    <div className="text-[10px] text-zinc-500">Vijay Nagar • Bhawarkua</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 font-semibold">
                    Verified
                  </span>
                </div>
                <div className="border border-zinc-200 rounded-xl p-2 flex items-center justify-between text-[11px]">
                  <div>
                    <div className="font-bold text-zinc-900">Mess &amp; Tiffin</div>
                    <div className="text-[10px] text-zinc-500">Weekly &amp; Monthly Plans</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 font-semibold">
                    Pause/Skip
                  </span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-5 border-t border-zinc-100 pt-2 text-[9px] text-center text-zinc-500">
              <span className="font-bold text-zinc-900">Home</span>
              <span>Orders</span>
              <span>Cart</span>
              <span>Offers</span>
              <span>Profile</span>
            </div>
          </div>
        </div>

        {/* 2. Restaurant & Mess Partner App Preview */}
        <div className="xl:col-span-3 flex flex-col gap-2">
          <div className="mx-auto px-4 py-1.5 rounded-full bg-zinc-800 text-white text-xs font-semibold shadow-sm">
            Restaurant &amp; Mess Partner
          </div>
          <div className="flex-1 bg-white border-[5px] border-zinc-800 rounded-[28px] p-3.5 shadow-md flex flex-col justify-between gap-3">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-xs text-zinc-900">Partner Kitchen</div>
                  <div className="text-[10px] text-zinc-500">FSSAI Verification Flow</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-zinc-100 border border-zinc-200 text-[10px] font-semibold text-zinc-700">
                  UI Preview
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-zinc-100 rounded-xl p-2.5 border border-zinc-200">
                  <div className="text-[10px] text-zinc-500">Order Queue</div>
                  <div className="text-sm font-extrabold text-zinc-900 mt-0.5">Live DB</div>
                </div>
                <div className="bg-zinc-100 rounded-xl p-2.5 border border-zinc-200">
                  <div className="text-[10px] text-zinc-500">Today&apos;s Sales</div>
                  <div className="text-sm font-extrabold text-zinc-900 mt-0.5">Verified</div>
                </div>
              </div>
              <div className="flex gap-2 text-[10px] font-semibold border-b border-zinc-200 pb-1.5 text-zinc-500">
                <span className="text-zinc-900 border-b-2 border-zinc-900 pb-1">Orders</span>
                <span>Menu</span>
                <span>Subscriptions</span>
              </div>
              <div className="border border-zinc-200 rounded-2xl p-3 space-y-2">
                <div className="flex justify-between text-[11px] font-bold text-zinc-900">
                  <span>Incoming Order</span>
                  <span className="text-zinc-400">Accept/Reject</span>
                </div>
                <div className="text-[10px] text-zinc-600">
                  Validated backend status transitions: Placed → Preparing → Ready.
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="text-center py-1.5 rounded-lg border border-zinc-300 text-[11px] font-semibold text-zinc-700">
                    Reject
                  </div>
                  <div className="text-center py-1.5 rounded-lg bg-zinc-800 text-white text-[11px] font-semibold">
                    Accept
                  </div>
                </div>
              </div>
              <div className="bg-zinc-100 border border-zinc-200 rounded-xl p-2.5 flex justify-between items-center text-[11px]">
                <div>
                  <div className="font-bold text-zinc-900">Mess Subscriptions</div>
                  <div className="text-[10px] text-zinc-500">Daily menu &amp; kitchen counts</div>
                </div>
                <span className="text-zinc-700 font-semibold">→</span>
              </div>
            </div>
            <div className="grid grid-cols-4 border-t border-zinc-100 pt-2 text-[9px] text-center text-zinc-500">
              <span className="font-bold text-zinc-900">Dash</span>
              <span>Orders</span>
              <span>Earnings</span>
              <span>Profile</span>
            </div>
          </div>
        </div>

        {/* 3. Delivery Partner App Preview */}
        <div className="xl:col-span-3 flex flex-col gap-2">
          <div className="mx-auto px-4 py-1.5 rounded-full bg-zinc-800 text-white text-xs font-semibold shadow-sm">
            Delivery Partner App
          </div>
          <div className="flex-1 bg-white border-[5px] border-zinc-800 rounded-[28px] p-3.5 shadow-md flex flex-col justify-between gap-3">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-zinc-900">
                  <span className="h-2 w-2 rounded-full bg-zinc-600" /> Online Toggle
                </span>
                <span className="text-[10px] text-zinc-500">OTP Flow</span>
              </div>
              <div className="border border-zinc-200 rounded-2xl p-3 space-y-2 bg-zinc-50">
                <div className="flex justify-between text-[11px] font-bold text-zinc-900">
                  <span>Delivery Request</span>
                  <span className="px-1.5 py-0.5 rounded bg-zinc-200 text-zinc-700 text-[10px]">
                    Atomic Lock
                  </span>
                </div>
                <div className="text-[10px] text-zinc-600 space-y-1">
                  <div>● Pickup: Verified Restaurant</div>
                  <div>● Drop: Vijay Nagar, Indore</div>
                </div>
                {/* Clean monochrome route illustration */}
                <div className="h-24 rounded-xl bg-zinc-200/80 border border-zinc-300 relative overflow-hidden flex items-center justify-center">
                  <svg viewBox="0 0 220 90" className="w-full h-full">
                    <path
                      d="M0 30 H220 M0 65 H220 M55 0 V90 M135 0 V90 M180 0 V90"
                      stroke="#D4D4D8"
                      strokeWidth="3"
                    />
                    <path
                      d="M40 65 C75 65, 85 28, 125 32 S170 50, 185 24"
                      stroke="#374151"
                      strokeWidth="3.5"
                      fill="none"
                      strokeDasharray="6 4"
                    />
                    <circle cx="40" cy="65" r="6" fill="#18181B" />
                    <circle cx="185" cy="24" r="6" fill="#52525B" />
                  </svg>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  <div className="text-center py-1.5 rounded-lg bg-zinc-800 text-white text-[11px] font-semibold">
                    Accept Delivery
                  </div>
                  <div className="text-center py-1 rounded-lg border border-zinc-300 bg-white text-[11px] font-semibold text-zinc-700">
                    Reject
                  </div>
                </div>
              </div>
              <div className="flex justify-between items-center text-[11px] border-t border-zinc-100 pt-2">
                <span className="text-zinc-500">Live GPS Tracking</span>
                <span className="font-bold text-zinc-900">Socket.IO</span>
              </div>
            </div>
            <div className="grid grid-cols-4 border-t border-zinc-100 pt-2 text-[9px] text-center text-zinc-500">
              <span className="font-bold text-zinc-900">Home</span>
              <span>Trips</span>
              <span>Earnings</span>
              <span>Profile</span>
            </div>
          </div>
        </div>

        {/* 4. Admin Dashboard Preview */}
        <div className="xl:col-span-3 flex flex-col gap-2">
          <div className="mx-auto px-4 py-1.5 rounded-full bg-zinc-800 text-white text-xs font-semibold shadow-sm">
            Admin Dashboard
          </div>
          <div className="flex-1 bg-[#18181B] border-[5px] border-zinc-800 rounded-2xl overflow-hidden shadow-md flex flex-col">
            <div className="flex flex-1 min-h-[290px]">
              <div className="w-24 bg-[#18181B] border-r border-zinc-800 p-2.5 space-y-2 text-[10px] text-zinc-400">
                <div className="flex items-center gap-1.5 pb-2 border-b border-zinc-800">
                  <BiteRouteLogo size={20} inverted showText={false} />
                  <span className="font-bold text-white text-[10px]">Admin</span>
                </div>
                {[
                  "Overview",
                  "Orders",
                  "Restaurants",
                  "Mess/Tiffin",
                  "Riders",
                  "Payments",
                  "Support",
                  "Compliance",
                ].map((m, idx) => (
                  <div
                    key={m}
                    className={`px-2 py-1 rounded ${
                      idx === 0 ? "bg-zinc-700 text-white font-semibold" : ""
                    }`}
                  >
                    {m}
                  </div>
                ))}
              </div>
              <div className="flex-1 bg-[#F4F4F5] p-3 space-y-2.5">
                <div className="bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5 text-[10px] text-zinc-500">
                  Search orders, restaurants...
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="bg-white border border-zinc-200 rounded-lg p-2">
                    <div className="text-[9px] text-zinc-500">Orders</div>
                    <div className="text-xs font-extrabold text-zinc-900">Real DB</div>
                  </div>
                  <div className="bg-white border border-zinc-200 rounded-lg p-2">
                    <div className="text-[9px] text-zinc-500">Approvals</div>
                    <div className="text-xs font-extrabold text-zinc-900">FSSAI</div>
                  </div>
                </div>
                <div className="bg-white border border-zinc-200 rounded-lg p-2.5 space-y-1.5">
                  <div className="text-[9px] font-bold text-zinc-700">
                    Platform Controls (17 Routes)
                  </div>
                  <div className="h-14 flex items-end gap-1.5 pt-1">
                    {[35, 55, 42, 70, 62, 85].map((h, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-t bg-zinc-400"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                </div>
                <div className="bg-white border border-zinc-200 rounded-lg p-2 text-[9px] text-zinc-600 space-y-1">
                  <div className="flex justify-between">
                    <span>Audit Logging</span>
                    <span className="font-bold text-zinc-900">Active</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pilot Gate</span>
                    <span className="font-bold text-zinc-900">Indore</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-zinc-900 text-center text-[9px] text-zinc-400 py-1">
              apps/admin_web • Live DB Driven (No Fake Stats)
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Row: Tiffin Meal Subscriptions + Key Features (matches mockup!) */}
      <section className="grid lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-3xl p-6 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-zinc-900">
                🍱 Tiffin Meal Subscriptions
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Daily • Weekly • Monthly • Pause / Skip Anytime before cutoff
              </p>
            </div>
            <Link
              href="/explore?category=MESS_TIFFIN"
              className="px-4 py-2 rounded-xl bg-zinc-800 text-white text-xs font-semibold hover:bg-zinc-950 self-start"
            >
              Subscribe Now →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 text-center space-y-2">
              <div className="text-4xl">🥗</div>
              <div className="font-bold text-sm text-zinc-900">Weekly Plan (5 Days)</div>
              <div className="text-[11px] text-zinc-500">Illustrative sample pricing</div>
              <div className="text-xl font-extrabold text-zinc-900">
                ₹699 <span className="text-xs font-medium text-zinc-500">/ week</span>
              </div>
              <Link
                href="/explore?category=MESS_TIFFIN"
                className="block py-2 rounded-xl bg-zinc-800 text-white text-xs font-semibold hover:bg-zinc-950"
              >
                Choose Plan
              </Link>
            </div>
            <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 text-center space-y-2">
              <div className="text-4xl">🍱</div>
              <div className="font-bold text-sm text-zinc-900">Monthly Plan (30 Days)</div>
              <div className="text-[11px] text-zinc-500">Illustrative sample pricing</div>
              <div className="text-xl font-extrabold text-zinc-900">
                ₹2,499 <span className="text-xs font-medium text-zinc-500">/ month</span>
              </div>
              <Link
                href="/explore?category=MESS_TIFFIN"
                className="block py-2 rounded-xl bg-zinc-800 text-white text-xs font-semibold hover:bg-zinc-950"
              >
                Choose Plan
              </Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-3xl p-6 space-y-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-zinc-900">★ Key Features</h2>
            <span className="text-[11px] font-semibold text-zinc-500">Built in Monorepo</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {KEY_FEATURES.map((f) => (
              <div
                key={f.label}
                className="bg-zinc-50 border border-zinc-200 rounded-2xl p-3 text-center space-y-1.5"
              >
                <div className="text-2xl">{f.icon}</div>
                <div className="text-[11px] font-semibold text-zinc-800 leading-tight">
                  {f.label}
                </div>
              </div>
            ))}
          </div>
          <div className="bg-zinc-100 border border-zinc-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-zinc-900">
                Indore Pilot Zones Ready
              </div>
              <div className="text-[11px] text-zinc-600">
                Vijay Nagar (Scheme 54 / AB Road) &amp; Bhawarkua (DAVV / Coaching Hubs)
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Link
                href="/indore/vijay-nagar"
                className="px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs font-semibold text-zinc-800 hover:bg-zinc-200"
              >
                Vijay Nagar
              </Link>
              <Link
                href="/indore/bhawarkua"
                className="px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs font-semibold text-zinc-800 hover:bg-zinc-200"
              >
                Bhawarkua
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Browse by Category Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-zinc-900">Browse by Category</h2>
          <Link href="/explore" className="text-sm font-semibold text-zinc-700 hover:text-zinc-950">
            View All →
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { href: "/explore?category=RESTAURANT", emoji: "🍛", title: "Restaurants", sub: "Thalis, Indian & combos" },
            { href: "/explore?category=CAFE", emoji: "☕", title: "Cafes", sub: "Coffee, chai & snacks" },
            { href: "/explore?category=CLOUD_KITCHEN", emoji: "🥡", title: "Cloud Kitchens", sub: "Bowls, biryani & rolls" },
            { href: "/explore?category=MESS_TIFFIN", emoji: "🍱", title: "Mess & Tiffin", sub: "Weekly & monthly plans" },
          ].map((c) => (
            <Link
              key={c.title}
              href={c.href}
              className="border border-zinc-200 rounded-2xl p-5 hover:border-zinc-800 hover:shadow-sm transition bg-white"
            >
              <div className="text-4xl">{c.emoji}</div>
              <div className="font-bold text-base text-zinc-900 mt-3">{c.title}</div>
              <div className="text-xs text-zinc-500 mt-0.5">{c.sub}</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
