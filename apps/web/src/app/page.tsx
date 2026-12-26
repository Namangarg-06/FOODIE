import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "BiteRoute — Fresh Local Food & Flexible Tiffins in Indore",
  description:
    "Order from FSSAI-verified local restaurants or subscribe to flexible weekly & monthly tiffins in Indore pilot zones.",
};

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
    <div className="max-w-6xl mx-auto px-5 py-16 space-y-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="grid md:grid-cols-2 gap-10 items-center">
        <div className="space-y-5">
          <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
            Indore Pilot Launch — Vijay Nagar & Bhawarkua
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 leading-tight">
            Everyday Meals & Local Cravings, Delivered Fairly.
          </h1>
          <p className="text-slate-600 text-base leading-relaxed">
            BiteRoute connects Indore with verified local restaurants, cloud kitchens,
            messes, and tiffin services — offering transparent checkout pricing and
            flexible weekly or monthly meal plans you can pause or skip before cutoff.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/explore"
              className="px-5 py-3 rounded-xl bg-[#0E7C66] text-white font-semibold text-sm hover:opacity-90"
            >
              Browse Cafes, Food &amp; Mess →
            </Link>
            <Link
              href="/explore?category=MESS_TIFFIN"
              className="px-5 py-3 rounded-xl border border-slate-300 text-slate-800 font-semibold text-sm hover:bg-slate-50"
            >
              Explore Meal Subscriptions
            </Link>
          </div>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-8 space-y-4">
          <h2 className="font-bold text-lg text-[#0E7C66]">Why BiteRoute?</h2>
          <ul className="space-y-3 text-sm text-slate-700">
            <li>• <strong>FSSAI-Verified Kitchens Only:</strong> No unverified sellers go live.</li>
            <li>• <strong>Built for Daily Meals:</strong> Weekly &amp; monthly tiffins with real daily menus, skip cutoffs, and pause controls.</li>
            <li>• <strong>Transparent Pricing:</strong> Clear breakdown of food, delivery fee, platform fee, and taxes before checkout.</li>
            <li>• <strong>OTP-Verified Delivery:</strong> Secure pickup and customer delivery verification.</li>
          </ul>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-extrabold text-slate-900">Browse by Category</h2>
          <Link href="/explore" className="text-sm font-semibold text-[#0E7C66] hover:underline">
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
              className="border border-slate-200 rounded-2xl p-5 hover:border-[#0E7C66] hover:shadow-sm transition bg-white"
            >
              <div className="text-4xl">{c.emoji}</div>
              <div className="font-bold text-base mt-3">{c.title}</div>
              <div className="text-xs text-slate-500 mt-0.5">{c.sub}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid md:grid-cols-2 gap-6">
        <Link
          href="/indore/vijay-nagar"
          className="border border-slate-200 rounded-2xl p-6 hover:border-[#0E7C66] transition"
        >
          <h3 className="font-bold text-lg">Vijay Nagar Pilot Zone</h3>
          <p className="text-sm text-slate-600 mt-1">
            Fast local delivery & office lunch plans around Scheme 54 & AB Road.
          </p>
        </Link>
        <Link
          href="/indore/bhawarkua"
          className="border border-slate-200 rounded-2xl p-6 hover:border-[#0E7C66] transition"
        >
          <h3 className="font-bold text-lg">Bhawarkua Pilot Zone</h3>
          <p className="text-sm text-slate-600 mt-1">
            Student-friendly mess & tiffin subscriptions near DAVV & coaching hubs.
          </p>
        </Link>
      </section>
    </div>
  );
}
