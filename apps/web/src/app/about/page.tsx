import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About BiteRoute",
  description: "Our story, mission, and vision for sustainable local food delivery starting in Indore.",
};

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-5 py-14 space-y-6">
      <h1 className="text-3xl font-extrabold">About BiteRoute</h1>
      <p className="text-slate-700 leading-relaxed">
        BiteRoute started with a simple observation in Indore: students, PG residents,
        and working professionals deserve reliable, hygienic daily meals without paying
        inflated commissions or struggling with chaotic WhatsApp tiffin coordination.
      </p>
      <div className="grid md:grid-cols-2 gap-5 pt-4">
        <div className="border rounded-2xl p-5">
          <h2 className="font-bold text-[#0E7C66]">Our Mission</h2>
          <p className="text-sm text-slate-600 mt-2">
            Empower local Indian kitchens, messes, and tiffin makers with fair digital
            tools while delivering honest, dependable everyday food to neighborhoods.
          </p>
        </div>
        <div className="border rounded-2xl p-5">
          <h2 className="font-bold text-[#0E7C66]">Our Vision</h2>
          <p className="text-sm text-slate-600 mt-2">
            Become India&apos;s most trusted hyper-local food & daily meal subscription
            platform — starting thoughtfully in Indore before expanding city by city.
          </p>
        </div>
      </div>
    </div>
  );
}
