import React, { useState } from "react";

export function ProfileDrawer({
  open,
  onClose,
  user,
  ordersCount,
  subsCount,
  addressesCount,
  favCount,
  coupons,
  onOpenOrders,
  onOpenSubs,
  onOpenAddresses,
  onNotify,
  onLogout,
}: {
  open: boolean;
  onClose: () => void;
  user: any;
  ordersCount: number;
  subsCount: number;
  addressesCount: number;
  favCount: number;
  coupons: any[];
  onOpenOrders: () => void;
  onOpenSubs: () => void;
  onOpenAddresses: () => void;
  onNotify: (msg: string) => void;
  onLogout: () => void;
}) {
  const [subView, setSubView] = useState<"MENU" | "OFFERS" | "HELP">("MENU");

  if (!open || !user) return null;

  const initials = String(user.name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p: string) => p[0]?.toUpperCase() || "")
    .join("") || "U";

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`${label} copied!`);
    } catch {
      onNotify(`Code: ${text}`);
    }
  };

  return (
    <div className="fixed inset-0 z-[85] bg-black/55 flex items-end sm:items-center justify-end p-0 sm:p-0">
      <div className="bg-zinc-100 w-full sm:max-w-sm h-[92dvh] sm:h-full rounded-t-3xl sm:rounded-none flex flex-col overflow-hidden shadow-2xl">
        {/* Top Charcoal Profile Header */}
        <div className="bg-[#18181B] text-white px-5 py-5 space-y-4 shrink-0" style={{ paddingTop: "max(1.25rem, env(safe-area-inset-top))" }}>
          <div className="flex items-center justify-between">
            {subView !== "MENU" ? (
              <button onClick={() => setSubView("MENU")} className="px-3 py-1 rounded-lg bg-zinc-800 text-xs font-bold">
                ← Back
              </button>
            ) : (
              <span className="text-[10px] font-black uppercase tracking-widest text-[#FACC15]">My Account</span>
            )}
            <button onClick={() => { setSubView("MENU"); onClose(); }} className="h-8 w-8 rounded-full bg-zinc-800 hover:bg-zinc-700 font-bold text-xs">
              ✕
            </button>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="h-14 w-14 rounded-2xl bg-[#FACC15] text-[#18181B] flex items-center justify-center text-xl font-black shadow-lg shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-lg font-black truncate">{user.name || "DINE FAST Foodie"}</div>
              {user.phone && <div className="text-xs text-zinc-300 font-semibold">{user.phone}</div>}
              {user.email && <div className="text-[11px] text-zinc-400 truncate">{user.email}</div>}
            </div>
          </div>

          {/* Rewards & Referral Quick Stats */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-zinc-800/90 border border-zinc-700 px-3 py-2">
              <div className="text-[10px] text-zinc-400 font-bold">Reward Points</div>
              <div className="text-base font-black text-[#FACC15]">{user.rewardPoints ?? 0} pts</div>
            </div>
            <button
              onClick={() => user.referralCode && copyText(user.referralCode, "Referral code")}
              className="rounded-xl bg-zinc-800/90 border border-zinc-700 hover:border-[#FACC15] px-3 py-2 text-left transition"
            >
              <div className="text-[10px] text-zinc-400 font-bold">Referral Code (Tap)</div>
              <div className="text-xs font-black text-white font-mono truncate">{user.referralCode || "—"}</div>
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}>
          {subView === "MENU" && (
            <>
              <div className="bg-white rounded-2xl border border-zinc-200 divide-y divide-zinc-100 shadow-sm overflow-hidden">
                <button
                  onClick={() => { onClose(); onOpenOrders(); }}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-yellow-50 text-left transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="h-9 w-9 rounded-xl bg-zinc-100 flex items-center justify-center text-lg">📦</span>
                    <div>
                      <div className="text-sm font-black text-[#18181B]">My Orders</div>
                      <div className="text-[11px] text-zinc-500">Live tracking, OTP &amp; history</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {ordersCount > 0 && <span className="px-2 py-0.5 rounded-full bg-[#FACC15] text-[#18181B] text-[10px] font-black">{ordersCount}</span>}
                    <span className="text-zinc-400 font-bold">›</span>
                  </div>
                </button>

                <button
                  onClick={() => { onClose(); onOpenSubs(); }}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-yellow-50 text-left transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="h-9 w-9 rounded-xl bg-zinc-100 flex items-center justify-center text-lg">🍱</span>
                    <div>
                      <div className="text-sm font-black text-[#18181B]">Mess &amp; Tiffin Plans</div>
                      <div className="text-[11px] text-zinc-500">Manage Monthly &amp; Yearly subscriptions</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {subsCount > 0 && <span className="px-2 py-0.5 rounded-full bg-[#18181B] text-[#FACC15] text-[10px] font-black">{subsCount}</span>}
                    <span className="text-zinc-400 font-bold">›</span>
                  </div>
                </button>

                <button
                  onClick={() => { onClose(); onOpenAddresses(); }}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-yellow-50 text-left transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="h-9 w-9 rounded-xl bg-zinc-100 flex items-center justify-center text-lg">📍</span>
                    <div>
                      <div className="text-sm font-black text-[#18181B]">Saved Addresses</div>
                      <div className="text-[11px] text-zinc-500">Edit, share or delete addresses</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-zinc-500">{addressesCount}</span>
                    <span className="text-zinc-400 font-bold">›</span>
                  </div>
                </button>

                <button
                  onClick={() => setSubView("OFFERS")}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-yellow-50 text-left transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="h-9 w-9 rounded-xl bg-zinc-100 flex items-center justify-center text-lg">🎟️</span>
                    <div>
                      <div className="text-sm font-black text-[#18181B]">Coupons &amp; Offers</div>
                      <div className="text-[11px] text-zinc-500">Tap to copy active promo codes</div>
                    </div>
                  </div>
                  <span className="text-zinc-400 font-bold">›</span>
                </button>

                <div className="px-4 py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="h-9 w-9 rounded-xl bg-zinc-100 flex items-center justify-center text-lg">❤️</span>
                    <div>
                      <div className="text-sm font-black text-[#18181B]">Favourite Kitchens</div>
                      <div className="text-[11px] text-zinc-500">{favCount} saved on DINE FAST</div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => user.referralCode && copyText(user.referralCode, "Referral code")}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-yellow-50 text-left transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="h-9 w-9 rounded-xl bg-zinc-100 flex items-center justify-center text-lg">🎁</span>
                    <div>
                      <div className="text-sm font-black text-[#18181B]">Refer &amp; Earn</div>
                      <div className="text-[11px] text-zinc-500">Share code {user.referralCode || ""} with friends</div>
                    </div>
                  </div>
                  <span className="text-zinc-400 font-bold">›</span>
                </button>

                <button
                  onClick={() => setSubView("HELP")}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-yellow-50 text-left transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="h-9 w-9 rounded-xl bg-zinc-100 flex items-center justify-center text-lg">❓</span>
                    <div>
                      <div className="text-sm font-black text-[#18181B]">Help &amp; Support</div>
                      <div className="text-[11px] text-zinc-500">Orders, refunds &amp; FAQs</div>
                    </div>
                  </div>
                  <span className="text-zinc-400 font-bold">›</span>
                </button>
              </div>

              <button
                onClick={() => { onClose(); onLogout(); }}
                className="w-full bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 rounded-2xl py-3.5 text-sm font-black flex items-center justify-center gap-2 shadow-sm transition"
              >
                🚪 Logout
              </button>

              <p className="text-[10px] text-center text-zinc-400 font-semibold pt-1">
                DINE FAST • Zero Hidden Fees • Offline Menu Prices
              </p>
            </>
          )}

          {subView === "OFFERS" && (
            <div className="space-y-2.5">
              <h3 className="font-black text-sm text-[#18181B] px-1">Available Coupons</h3>
              {coupons.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-zinc-300 p-6 text-center text-xs text-zinc-500">
                  No active coupons right now.
                </div>
              ) : (
                coupons.map((c) => (
                  <div key={c.id} className="bg-white rounded-2xl border border-zinc-200 p-4 flex items-center justify-between gap-3 shadow-sm">
                    <div>
                      <div className="font-black text-xs font-mono text-[#18181B] bg-yellow-100 inline-block px-2 py-0.5 rounded">{c.code}</div>
                      <div className="font-black text-sm mt-1">{c.title}</div>
                      <div className="text-[11px] text-zinc-500">{c.description}</div>
                    </div>
                    <button
                      onClick={() => copyText(c.code, `Coupon ${c.code}`)}
                      className="px-3 py-1.5 rounded-xl bg-[#18181B] text-[#FACC15] text-[11px] font-black shrink-0"
                    >
                      Copy
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {subView === "HELP" && (
            <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3 text-xs text-zinc-600 shadow-sm">
              <h3 className="font-black text-base text-[#18181B]">Help &amp; Support</h3>
              <p><strong>Order Tracking:</strong> Open <em>My Orders → Track Live</em> to watch your delivery partner on the map and view your 4-digit Delivery OTP.</p>
              <p><strong>Zero Hidden Fees:</strong> DINE FAST charges ₹0 platform fee and ₹0 packaging fee. Delivery is ₹15 under 6 km and ₹29 above 6 km.</p>
              <p><strong>Cancellations:</strong> Orders can be cancelled before restaurant acceptance from your Orders screen.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
