import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Deliver With BiteRoute",
  description: "Become a verified delivery partner in Indore with clear per-delivery earnings and safety-first training.",
};

export default function DeliveryPartnersPage() {
  return (
    <div className="max-w-4xl mx-auto px-5 py-14 space-y-6">
      <h1 className="text-3xl font-extrabold">Ride With BiteRoute</h1>
      <p className="text-sm text-slate-700 leading-relaxed">
        Join our controlled Indore pilot fleet with compact delivery zones (2.5–3.5 km),
        clear separation of estimated vs settled earnings, mandatory safety training,
        and consent-based location tracking only during active deliveries.
      </p>
      <p className="text-sm text-slate-700">
        Rider onboarding inquiries: <span className="font-mono">[RIDER_EMAIL]</span>
      </p>
    </div>
  );
}
