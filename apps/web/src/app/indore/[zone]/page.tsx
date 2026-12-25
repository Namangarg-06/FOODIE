import type { Metadata } from "next";
import { notFound } from "next/navigation";

// Local landing pages exist ONLY for genuinely planned/supported Indore pilot zones!
const SUPPORTED_ZONES: Record<
  string,
  { name: string; focus: string; description: string; radius: string }
> = {
  "vijay-nagar": {
    name: "Vijay Nagar, Indore",
    focus: "IT Offices, PGs & Cloud Kitchens",
    description:
      "BiteRoute's primary Indore pilot zone around Scheme 54 & AB Road — fast local delivery and daily office lunch tiffin plans.",
    radius: "3.5 km pilot delivery radius",
  },
  bhawarkua: {
    name: "Bhawarkua, Indore",
    focus: "Students, Hostels, PGs & Mess Subscriptions",
    description:
      "BiteRoute's student-focused Indore pilot zone near DAVV and coaching hubs — flexible weekly and monthly mess & tiffin plans.",
    radius: "3.0 km pilot delivery radius",
  },
};

export function generateStaticParams() {
  return Object.keys(SUPPORTED_ZONES).map((zone) => ({ zone }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ zone: string }>;
}): Promise<Metadata> {
  const { zone } = await params;
  const info = SUPPORTED_ZONES[zone];
  if (!info) return {};
  return {
    title: `Food Delivery & Tiffins in ${info.name}`,
    description: info.description,
  };
}

export default async function IndoreZonePage({
  params,
}: {
  params: Promise<{ zone: string }>;
}) {
  const { zone } = await params;
  const info = SUPPORTED_ZONES[zone];
  if (!info) notFound();

  return (
    <div className="max-w-4xl mx-auto px-5 py-14 space-y-5">
      <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-[#0E7C66] text-xs font-semibold">
        Pilot Service Area • {info.radius}
      </span>
      <h1 className="text-3xl font-extrabold">{info.name}</h1>
      <p className="text-slate-700 leading-relaxed">{info.description}</p>
      <div className="border rounded-2xl p-5 text-sm text-slate-700">
        <strong>Primary Community Focus:</strong> {info.focus}
      </div>
    </div>
  );
}
