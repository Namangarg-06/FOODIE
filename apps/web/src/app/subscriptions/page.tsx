import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Flexible Mess & Tiffin Subscriptions in Indore",
  description: "Weekly and monthly home-style meal plans with daily menus, skip cutoffs, and pause/resume controls.",
};

export default function SubscriptionsPage() {
  return (
    <div className="max-w-4xl mx-auto px-5 py-14 space-y-6">
      <h1 className="text-3xl font-extrabold">Meal Subscriptions (Mess & Tiffin)</h1>
      <p className="text-sm text-slate-700 leading-relaxed">
        Designed for students, hostel/PG residents, and busy professionals in Indore.
        Browse daily menus published by FSSAI-verified kitchens, skip meals before the
        configured cutoff time, and pause/resume strictly per published plan terms.
      </p>
      <ul className="list-disc pl-5 text-sm text-slate-700 space-y-2">
        <li>Weekly, monthly, and custom durations</li>
        <li>Transparent breakfast, lunch &amp; dinner timings</li>
        <li>Paid subscriptions activate only after verified Razorpay payment</li>
        <li>Unique daily meal tracking — zero duplicate deliveries</li>
      </ul>
      <Link
        href="/explore?category=MESS_TIFFIN"
        className="inline-block mt-2 px-5 py-3 rounded-xl bg-[#0E7C66] text-white font-semibold text-sm hover:opacity-90"
      >
        Browse Mess &amp; Tiffin Preview Plans →
      </Link>
    </div>
  );
}
