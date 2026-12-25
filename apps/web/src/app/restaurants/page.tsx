import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Partner Your Restaurant or Tiffin Service",
  description: "Join BiteRoute's Indore pilot with transparent commission terms and subscription meal tools.",
};

export default function RestaurantsPage() {
  return (
    <div className="max-w-4xl mx-auto px-5 py-14 space-y-6">
      <h1 className="text-3xl font-extrabold">Partner With BiteRoute</h1>
      <p className="text-slate-700 text-sm leading-relaxed">
        Whether you run a restaurant, cafe, cloud kitchen, mess, tiffin service, or
        FSSAI-registered home kitchen in Indore, BiteRoute gives you order management,
        daily subscription menu scheduling, and transparent payout tracking.
      </p>
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900">
        <strong>Fairness Notice:</strong> BiteRoute does not promise guaranteed order
        volume. Every partner undergoes FSSAI, bank, and agreement verification before going live.
      </div>
      <p className="text-sm text-slate-700">
        Pilot onboarding contact: <span className="font-mono">[PARTNER_EMAIL]</span>
      </p>
    </div>
  );
}
