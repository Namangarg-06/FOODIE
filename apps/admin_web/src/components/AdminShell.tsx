"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bike,
  CreditCard,
  HeadphonesIcon,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Percent,
  Receipt,
  Settings,
  Store,
  Tag,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { adminFetch, clearAdminToken, getAdminRefreshToken, getAdminToken } from "@/lib/api";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/restaurants", label: "Restaurants", icon: Store },
  { href: "/riders", label: "Delivery Partners", icon: Bike },
  { href: "/orders", label: "Orders", icon: Receipt },
  { href: "/tracking", label: "Live Tracking", icon: BarChart3 },
  { href: "/commissions", label: "Commissions", icon: Percent },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/coupons", label: "Coupons", icon: Tag },
  { href: "/marketing", label: "Marketing & Loyalty", icon: BarChart3 },
  { href: "/subscriptions", label: "Mess & Tiffins", icon: UtensilsCrossed },
  { href: "/content", label: "Content & Banners", icon: ImageIcon },
  { href: "/support", label: "Support", icon: HeadphonesIcon },
  { href: "/compliance", label: "Compliance", icon: BarChart3 },
  { href: "/pilot", label: "Pilot Ops (Indore)", icon: BarChart3 },
  { href: "/intelligence", label: "BI & Multi-City", icon: BarChart3 },
  { href: "/settings", label: "Settings & Audit", icon: Settings },
];

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    const refreshToken = getAdminRefreshToken();
    try {
      await adminFetch("/auth/logout", {
        method: "POST",
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      });
    } catch {
      // Clear local session even if backend is unreachable
    }
    clearAdminToken();
    router.replace("/login");
  };

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      router.replace("/login");
    } else {
      setReady(true);
    }
  }, [router]);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Verifying admin session...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      <aside className="hidden md:flex w-64 flex-col bg-gradient-to-b from-[#0F172A] via-[#1E293B] to-[#1E3A5F] text-slate-200 shrink-0">
        <div className="p-5 border-b border-white/10 flex items-center gap-2.5">
          <svg width="36" height="36" viewBox="0 0 48 48" fill="none" aria-hidden="true" className="shrink-0">
            <rect width="48" height="48" rx="12" fill="#3F3F46" />
            <path d="M14 11C14 9.89543 14.8954 9 16 9H25.5C30.7467 9 34.5 12.2 34.5 16.8C34.5 19.7 33 21.9 30.6 23.1C33.8 24.3 36 27 36 30.8C36 35.9 31.8 39 25.8 39H16C14.8954 39 14 38.1046 14 37V11Z" fill="#FFFFFF" />
            <rect x="19" y="14" width="2" height="20" rx="1" fill="#3F3F46" />
            <rect x="16.8" y="14" width="1.4" height="7" rx="0.7" fill="#3F3F46" />
            <rect x="21.8" y="14" width="1.4" height="7" rx="0.7" fill="#3F3F46" />
            <path d="M16.8 20.5C16.8 22.8 23.2 22.8 23.2 20.5" stroke="#3F3F46" strokeWidth="1.5" />
            <rect x="25.5" y="14.5" width="4.5" height="6.2" rx="3" fill="#3F3F46" />
            <rect x="25.5" y="26.3" width="5.5" height="7.2" rx="3.4" fill="#3F3F46" />
          </svg>
          <div>
            <div className="font-bold text-white leading-tight">BiteRoute</div>
            <div className="text-[11px] text-zinc-400">Admin Console</div>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-brand text-white"
                    : "text-slate-300 hover:bg-white/10"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-rose-300 hover:bg-rose-500/10"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] flex flex-col bg-gradient-to-b from-[#0F172A] via-[#1E293B] to-[#1E3A5F] text-slate-200 h-full z-10">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg width="30" height="30" viewBox="0 0 48 48" fill="none" aria-hidden="true" className="shrink-0">
                  <rect width="48" height="48" rx="12" fill="#3F3F46" />
                  <path d="M14 11C14 9.89543 14.8954 9 16 9H25.5C30.7467 9 34.5 12.2 34.5 16.8C34.5 19.7 33 21.9 30.6 23.1C33.8 24.3 36 27 36 30.8C36 35.9 31.8 39 25.8 39H16C14.8954 39 14 38.1046 14 37V11Z" fill="#FFFFFF" />
                  <rect x="19" y="14" width="2" height="20" rx="1" fill="#3F3F46" />
                  <rect x="16.8" y="14" width="1.4" height="7" rx="0.7" fill="#3F3F46" />
                  <rect x="21.8" y="14" width="1.4" height="7" rx="0.7" fill="#3F3F46" />
                  <path d="M16.8 20.5C16.8 22.8 23.2 22.8 23.2 20.5" stroke="#3F3F46" strokeWidth="1.5" />
                  <rect x="25.5" y="14.5" width="4.5" height="6.2" rx="3" fill="#3F3F46" />
                  <rect x="25.5" y="26.3" width="5.5" height="7.2" rx="3.4" fill="#3F3F46" />
                </svg>
                <span className="font-bold text-white text-sm">BiteRoute</span>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                      active
                        ? "bg-brand text-white"
                        : "text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="p-3 border-t border-white/10">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-rose-300 hover:bg-rose-500/10"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 md:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="text-base md:text-lg font-bold text-slate-900 truncate">
              {title}
            </h1>
          </div>
          <div className="flex items-center gap-2 md:gap-3 text-xs text-slate-500 shrink-0">
            <BarChart3 className="h-4 w-4 text-brand" />
            <span className="hidden sm:inline">Live Backend Data</span>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6 overflow-x-auto">{children}</main>
      </div>
    </div>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const cls =
    value === "APPROVED" ||
    value === "DELIVERED" ||
    value === "CAPTURED" ||
    value === "RESOLVED" ||
    value === "VERIFIED" ||
    value === "ACTIVE"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : value === "REJECTED" ||
          value === "CANCELLED" ||
          value === "SUSPENDED" ||
          value === "FAILED"
        ? "bg-rose-50 text-rose-700 border-rose-200"
        : "bg-amber-50 text-amber-700 border-amber-200";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${cls}`}
    >
      {value.replace(/_/g, " ")}
    </span>
  );
}
