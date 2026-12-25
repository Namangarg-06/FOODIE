import type { MetadataRoute } from "next";

const BASE = "https://biteroute.in";

export default function sitemap(): MetadataRoute.Sitemap {
  // Only include genuinely supported Indore pilot service areas (Vijay Nagar & Bhawarkua).
  const routes = [
    "",
    "/about",
    "/how-it-works",
    "/restaurants",
    "/delivery-partners",
    "/subscriptions",
    "/contact",
    "/legal",
    "/indore/vijay-nagar",
    "/indore/bhawarkua",
  ];
  return routes.map((path) => ({
    url: `${BASE}${path}`,
    lastModified: new Date("2026-12-26"),
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.7,
  }));
}
