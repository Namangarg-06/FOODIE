import type { Metadata } from "next";
import { FoodHomeClient } from "@/components/FoodHomeClient";

export const metadata: Metadata = {
  title: "BiteRoute — Order Food, Cafes & Daily Tiffins in Indore",
  description:
    "Order from FSSAI-verified local restaurants, cafes, cloud kitchens, or subscribe to weekly & monthly mess & tiffin plans in Indore.",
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
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <FoodHomeClient />
    </>
  );
}
