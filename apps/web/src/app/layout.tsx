import type { Metadata } from "next";
import Link from "next/link";
import { BiteRouteLogo } from "@/components/BiteRouteLogo";
import { SplashScreen } from "@/components/SplashScreen";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://biteroute.in"),
  title: {
    default: "BiteRoute — Order • Enjoy • Repeat | Indore Food & Tiffins",
    template: "%s | BiteRoute",
  },
  description:
    "Discover verified local restaurants, cafes, cloud kitchens, and flexible weekly/monthly mess & tiffin subscriptions in Indore with transparent pricing.",
  openGraph: {
    title: "BiteRoute — Your Complete Food Destination",
    description:
      "Restaurants, Cafes, Mess, Tiffin & Home Food — launching in Indore pilot zones (Vijay Nagar & Bhawarkua).",
    type: "website",
    locale: "en_IN",
  },
};

const NAV = [
  { href: "/", label: "Customer" },
  { href: "/partner", label: "Restaurant Partner" },
  { href: "/rider", label: "Delivery Rider" },
  { href: "/subscriptions", label: "Tiffins" },
  { href: "/contact", label: "Support" },
];

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col text-slate-900">
        <SplashScreen />
        <header className="border-b border-slate-200/90 bg-white/90 backdrop-blur sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
            <Link href="/" className="hover:opacity-90 transition">
              <BiteRouteLogo size={36} subtitle="Order • Enjoy • Repeat" />
            </Link>
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="hover:text-zinc-950 transition"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href="http://localhost:3000"
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl border border-zinc-300 bg-zinc-50 text-zinc-800 text-xs font-semibold hover:bg-zinc-200 transition"
              >
                Admin
              </a>
              <Link
                href="/"
                className="px-3.5 py-2 rounded-xl bg-zinc-800 text-white text-xs font-semibold hover:bg-zinc-950 transition"
              >
                Order Food
              </Link>
            </div>
          </div>
          <nav className="md:hidden flex items-center gap-4 px-5 pb-2.5 overflow-x-auto text-xs font-medium text-zinc-600">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap hover:text-zinc-950"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#1E3A5F] text-slate-300 text-sm py-10 px-5 mt-12 border-t border-slate-700/60">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between gap-6">
            <div>
              <BiteRouteLogo
                size={34}
                inverted
                subtitle="A Complete Food-Tech Platform for India"
              />
              <p className="text-xs text-zinc-400 mt-3">
                Pilot Launch Market: Vijay Nagar &amp; Bhawarkua, Indore, Madhya Pradesh.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-xs">
              <Link href="/indore/vijay-nagar" className="hover:text-white">
                Vijay Nagar
              </Link>
              <Link href="/indore/bhawarkua" className="hover:text-white">
                Bhawarkua
              </Link>
              <Link href="/legal" className="hover:text-white">
                Legal &amp; Grievance
              </Link>
              <Link href="/contact" className="hover:text-white">
                Help &amp; Support
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
