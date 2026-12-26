import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://biteroute.in"),
  title: {
    default: "BiteRoute — Fresh Local Food & Flexible Tiffins in Indore",
    template: "%s | BiteRoute",
  },
  description:
    "Discover verified local restaurants, cafes, cloud kitchens, and flexible weekly/monthly mess & tiffin subscriptions in Indore with transparent pricing.",
  openGraph: {
    title: "BiteRoute — Built for Local Food & Daily Meals",
    description:
      "Transparent food ordering and flexible daily tiffin subscriptions starting in Indore pilot zones (Vijay Nagar & Bhawarkua).",
    type: "website",
    locale: "en_IN",
  },
};

const NAV = [
  { href: "/explore", label: "Explore Food & Mess" },
  { href: "/subscriptions", label: "Meal Subscriptions" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/restaurants", label: "Partner With Us" },
  { href: "/contact", label: "Support" },
];

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <header className="border-b border-slate-200 bg-white sticky top-0 z-20">
          <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2 font-extrabold text-lg text-[#0E7C66]">
              <span className="h-8 w-8 rounded-lg bg-[#0E7C66] text-white flex items-center justify-center text-sm">
                BR
              </span>
              BiteRoute
            </Link>
            <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-700">
              {NAV.map((item) => (
                <Link key={item.href} href={item.href} className="hover:text-[#0E7C66]">
                  {item.label}
                </Link>
              ))}
            </nav>
            <Link
              href="/explore"
              className="md:hidden px-3 py-1.5 rounded-lg bg-[#0E7C66] text-white text-xs font-semibold shrink-0"
            >
              Explore Food
            </Link>
          </div>
          <nav className="md:hidden flex items-center gap-4 px-5 pb-2.5 overflow-x-auto text-xs font-medium text-slate-600">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap hover:text-[#0E7C66]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-[#101A17] text-slate-300 text-sm py-10 px-5 mt-12">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between gap-6">
            <div>
              <div className="font-bold text-white text-base">BiteRoute</div>
              <p className="text-xs text-slate-400 mt-1">
                Pilot Launch Market: Vijay Nagar & Bhawarkua, Indore, Madhya Pradesh.
              </p>
            </div>
            <div className="flex flex-wrap gap-5 text-xs">
              <Link href="/indore/vijay-nagar" className="hover:text-white">Vijay Nagar</Link>
              <Link href="/indore/bhawarkua" className="hover:text-white">Bhawarkua</Link>
              <Link href="/legal" className="hover:text-white">Legal & Grievance</Link>
              <Link href="/contact" className="hover:text-white">Help & Support</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
