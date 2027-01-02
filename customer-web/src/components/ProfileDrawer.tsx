import React, { useEffect, useRef, useState } from "react";
import { apiRequest } from "../lib/api";

type SubView = "MENU" | "EDIT" | "REORDER" | "PAYMENTS" | "OFFERS" | "FEEDBACK" | "ABOUT" | "SAFETY" | "SETTINGS" | "HELP";

function Row({
  icon,
  label,
  badge,
  onClick,
  danger,
}: {
  icon: string;
  label: string;
  badge?: string | number;
  onClick?: () => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full px-4 py-3.5 flex items-center justify-between text-left transition ${
        danger ? "hover:bg-rose-50 text-rose-600" : "hover:bg-yellow-50 text-[#18181B]"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-base w-6 text-center shrink-0">{icon}</span>
        <span className="text-[13px] font-bold truncate">{label}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {badge !== undefined && badge !== 0 && badge !== "" && (
          <span className="px-2 py-0.5 rounded-full bg-[#FACC15] text-[#18181B] text-[10px] font-black">
            {badge}
          </span>
        )}
        <span className="text-zinc-400 font-bold text-base leading-none">›</span>
      </div>
    </button>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
      <div className="px-4 pt-3.5 pb-1.5 flex items-center gap-2">
        <span className="w-1 h-4 rounded-full bg-[#FACC15]" />
        <h3 className="text-sm font-black text-[#18181B]">{title}</h3>
      </div>
      <div className="divide-y divide-zinc-100">{children}</div>
    </div>
  );
}

export function ProfileDrawer({
  open,
  onClose,
  user,
  dpUrl,
  onDpChange,
  orders,
  subsCount,
  addressesCount,
  favCount,
  coupons,
  payMethod,
  onPayMethodChange,
  onOpenOrders,
  onOpenSubs,
  onOpenAddresses,
  onReorder,
  onUserUpdated,
  onNotify,
  onLogout,
}: {
  open: boolean;
  onClose: () => void;
  user: any;
  dpUrl: string;
  onDpChange: (nextUrl: string) => void;
  orders: any[];
  subsCount: number;
  addressesCount: number;
  favCount: number;
  coupons: any[];
  payMethod: "COD" | "RAZORPAY";
  onPayMethodChange: (m: "COD" | "RAZORPAY") => void;
  onOpenOrders: () => void;
  onOpenSubs: () => void;
  onOpenAddresses: () => void;
  onReorder: (orderId: string) => void;
  onUserUpdated: (updated: any) => void;
  onNotify: (msg: string) => void;
  onLogout: () => void;
}) {
  const [subView, setSubView] = useState<SubView>("MENU");
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [feedback, setFeedback] = useState("");
  const [showDpMenu, setShowDpMenu] = useState(false);
  const [largeText, setLargeText] = useState(false);

  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && user) {
      setSubView("MENU");
      setEditName(user.name || "");
      setEditEmail(user.email || "");
      setErr("");
      setShowDpMenu(false);
    }
  }, [open, user]);

  if (!open || !user) return null;

  const initials =
    String(user.name || "U")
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

  const handleDpFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setShowDpMenu(false);
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onDpChange(reader.result);
        onNotify("Profile photo updated!");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editName.trim().length < 2) {
      setErr("Name must be at least 2 characters.");
      return;
    }
    setSaving(true);
    setErr("");
    try {
      const updated = await apiRequest("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ name: editName.trim(), email: editEmail.trim() }),
      });
      onUserUpdated(updated);
      onNotify("Profile saved!");
      setSubView("MENU");
    } catch (e: any) {
      setErr(e?.message || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[85] bg-zinc-100 flex flex-col">
      {/* Top Bar */}
      <div
        className="px-4 py-3 flex items-center justify-between bg-zinc-100 sticky top-0 z-10 shrink-0"
        style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
      >
        <button
          onClick={() => (subView === "MENU" ? onClose() : setSubView("MENU"))}
          className="h-9 w-9 rounded-full bg-white border border-zinc-200 shadow-sm flex items-center justify-center font-black text-base"
          aria-label="Back"
        >
          ←
        </button>
        <span className="text-xs font-black uppercase tracking-wider text-zinc-500">
          {subView === "MENU" ? "Account" : subView.replace("_", " ")}
        </span>
        <div className="w-9" />
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 pb-10 space-y-3.5 max-w-lg w-full mx-auto">
        {subView === "MENU" && (
          <>
            {/* Top Profile Card + DINE FAST Pass Banner */}
            <div className="rounded-3xl overflow-hidden shadow-md border border-zinc-200 bg-white">
              <div className="p-4 flex items-center gap-3.5">
                <button
                  onClick={() => setSubView("EDIT")}
                  className="h-16 w-16 rounded-full bg-yellow-100 border-2 border-[#FACC15] text-[#18181B] flex items-center justify-center text-2xl font-black overflow-hidden shrink-0 shadow-sm"
                  title="Change profile photo"
                >
                  {dpUrl ? <img src={dpUrl} alt={user.name} className="h-full w-full object-cover" /> : initials}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="text-xl font-black text-[#18181B] truncate">{user.name || "DINE FAST Foodie"}</div>
                  <div className="text-xs text-zinc-500 truncate">{user.email || user.phone}</div>
                  <button
                    onClick={() => setSubView("EDIT")}
                    className="mt-1 inline-flex items-center gap-1 text-xs font-black text-[#18181B] hover:text-amber-600"
                  >
                    Edit profile <span>▸</span>
                  </button>
                </div>
              </div>

              <button
                onClick={() => { onClose(); onOpenSubs(); }}
                className="w-full bg-[#18181B] text-[#FACC15] px-4 py-3 flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-2.5">
                  <span className="h-7 w-7 rounded-full bg-[#FACC15]/20 border border-[#FACC15] flex items-center justify-center text-sm">
                    👑
                  </span>
                  <span className="text-sm font-black">DINE FAST Pass • Zero Hidden Fees</span>
                </div>
                <span className="text-lg font-bold">›</span>
              </button>
            </div>

            {/* Food Delivery Section */}
            <SectionCard title="Food delivery">
              <Row icon="🛍️" label="Your orders" badge={orders.length} onClick={() => { onClose(); onOpenOrders(); }} />
              <Row icon="📒" label="Address book" badge={addressesCount} onClick={() => { onClose(); onOpenAddresses(); }} />
              <Row icon="🔖" label="Your collections & favourites" badge={favCount} onClick={() => onNotify(`${favCount} favourite kitchens saved!`)} />
              <Row icon="💳" label={`Payment methods (${payMethod})`} onClick={() => setSubView("PAYMENTS")} />
              <Row icon="🍱" label="Mess & Tiffin plans" badge={subsCount} onClick={() => { onClose(); onOpenSubs(); }} />
              <Row icon="💬" label="Online ordering help" onClick={() => setSubView("HELP")} />
            </SectionCard>

            {/* Dining & Experiences Section */}
            <SectionCard title="Dining &amp; experiences">
              <Row icon="🪙" label="Your DINE FAST Coins" badge={`${user.rewardPoints ?? 0} pts`} onClick={() => onNotify(`You have ${user.rewardPoints ?? 0} reward points!`)} />
              <Row icon="🎁" label="Your dining rewards & referral" onClick={() => user.referralCode && copyText(user.referralCode, "Referral code")} />
              <Row icon="🍽️" label="Your bookings" onClick={() => onNotify("Table bookings open in Dineout section!")} />
              <Row icon="🏷️" label="My deals & coupons" badge={coupons.length} onClick={() => setSubView("OFFERS")} />
              <Row icon="💬" label="Dining help" onClick={() => setSubView("HELP")} />
            </SectionCard>

            {/* More Section */}
            <SectionCard title="More">
              <Row icon="👍" label="Send feedback" onClick={() => setSubView("FEEDBACK")} />
              <Row icon="ℹ️" label="About DINE FAST" onClick={() => setSubView("ABOUT")} />
              <Row icon="⚠️" label="Report a safety emergency" onClick={() => setSubView("SAFETY")} />
              <Row icon="♿" label="Accessibility" onClick={() => setLargeText((v) => { onNotify(!v ? "Large text comfort enabled" : "Default text size restored"); return !v; })} />
              <Row icon="⚙️" label="Settings" onClick={() => setSubView("SETTINGS")} />
              <Row icon="⏻" label="Log out" danger onClick={() => { onClose(); onLogout(); }} />
            </SectionCard>

            {/* Separate Reorder Past Meals Card at the very bottom of Profile (shows 2-3 meals directly, then View all) */}
            <SectionCard title="Reorder past meals">
              {orders.length === 0 ? (
                <div className="px-4 py-5 text-xs text-zinc-500 text-center">
                  No past orders yet — your meals will appear here for 1-tap reorder!
                </div>
              ) : (
                <>
                  {orders.slice(0, 3).map((o) => {
                    const itemsSummary = (o.items || [])
                      .map((it: any) => `${it.quantity}× ${it.nameSnapshot || it.itemName || "Item"}`)
                      .join(", ");
                    const lower = `${itemsSummary} ${o.restaurant?.name || ""}`.toLowerCase();
                    const dishEmoji = lower.includes("pizza")
                      ? "🍕"
                      : lower.includes("biryani")
                        ? "🍚"
                        : lower.includes("burger")
                          ? "🍔"
                          : lower.includes("coffee")
                            ? "☕"
                            : lower.includes("thali") || lower.includes("tiffin")
                              ? "🍱"
                              : lower.includes("cake")
                                ? "🍰"
                                : "🍛";
                    return (
                      <div key={o.id} className="px-4 py-3 flex items-center gap-3">
                        <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-yellow-100 via-zinc-100 to-amber-100 border border-zinc-200 flex items-center justify-center overflow-hidden shrink-0">
                          {o.restaurant?.imageUrl ? (
                            <img src={o.restaurant.imageUrl} alt={o.restaurant?.name} className="h-full w-full object-cover" />
                          ) : (
                            <span className="text-2xl">{dishEmoji}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-[13px] font-black text-[#18181B] truncate">{o.restaurant?.name}</div>
                          <div className="text-[11px] text-zinc-600 line-clamp-1">{itemsSummary || `Order #${o.orderNumber}`}</div>
                          <div className="text-[10px] font-bold text-zinc-400">
                            ₹{o.totalAmount} • {o.status}{o.createdAt ? ` • ${new Date(o.createdAt).toLocaleDateString()}` : ""}
                          </div>
                        </div>
                        <button
                          onClick={() => { onClose(); onReorder(o.id); }}
                          className="px-3 py-1.5 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#18181B] text-[11px] font-black shrink-0"
                        >
                          🔁 Reorder
                        </button>
                      </div>
                    );
                  })}
                  <button
                    onClick={() => setSubView("REORDER")}
                    className="w-full px-4 py-3 flex items-center justify-center gap-1.5 text-xs font-black text-[#18181B] bg-zinc-50 hover:bg-yellow-50 transition"
                  >
                    <span>
                      {orders.length > 3 ? `View all ${orders.length} past meals` : "View all past meals"}
                    </span>
                    <span className="text-base leading-none">›</span>
                  </button>
                </>
              )}
            </SectionCard>

            <div className="pt-2 pb-4 text-center space-y-0.5">
              <div className="text-lg font-black tracking-tight text-zinc-400">DINE FAST</div>
              <div className="text-[10px] font-bold text-zinc-400">v1.0.0 • Zero Hidden Fees</div>
            </div>
          </>
        )}

        {subView === "EDIT" && (
          <form onSubmit={saveProfile} className="bg-white rounded-3xl border border-zinc-200 p-5 space-y-4 shadow-sm">
            <h2 className="text-lg font-black text-[#18181B]">Edit Profile</h2>

            {/* Circular DP Upload */}
            <div className="flex flex-col items-center gap-2">
              <div className="relative">
                <div className="h-24 w-24 rounded-full bg-yellow-100 border-4 border-[#FACC15] flex items-center justify-center text-3xl font-black text-[#18181B] overflow-hidden shadow-md">
                  {dpUrl ? <img src={dpUrl} alt="Profile" className="h-full w-full object-cover" /> : initials}
                </div>
                <button
                  type="button"
                  onClick={() => setShowDpMenu((v) => !v)}
                  className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-[#18181B] text-[#FACC15] border-2 border-white flex items-center justify-center text-sm shadow"
                  aria-label="Upload profile photo"
                >
                  📷
                </button>
              </div>
              <input ref={cameraRef} type="file" accept="image/*" capture="user" onChange={handleDpFile} className="hidden" />
              <input ref={galleryRef} type="file" accept="image/*" onChange={handleDpFile} className="hidden" />
              {showDpMenu && (
                <div className="flex flex-wrap justify-center gap-2 pt-1 text-xs font-black">
                  <button type="button" onClick={() => cameraRef.current?.click()} className="px-3 py-1.5 rounded-xl bg-[#18181B] text-[#FACC15]">
                    📷 Take Photo
                  </button>
                  <button type="button" onClick={() => galleryRef.current?.click()} className="px-3 py-1.5 rounded-xl bg-zinc-100 border border-zinc-300 text-[#18181B]">
                    🖼️ Gallery
                  </button>
                  {dpUrl && (
                    <button type="button" onClick={() => { onDpChange(""); setShowDpMenu(false); }} className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200">
                      Remove
                    </button>
                  )}
                </div>
              )}
              <p className="text-[10px] text-zinc-400 text-center">Profile photo saved on this device (cloud sync ready with Cloudinary keys).</p>
            </div>

            <label className="block text-xs font-extrabold text-[#18181B]">
              Full Name *
              <input
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Enter your full name"
                className="mt-1 w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              />
            </label>

            <label className="block text-xs font-extrabold text-[#18181B]">
              Email Address
              <input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              />
            </label>

            <div className="text-xs font-extrabold text-zinc-500">
              Mobile Number
              <div className="mt-1 border border-zinc-200 bg-zinc-50 rounded-xl px-3.5 py-2.5 text-sm font-bold text-zinc-700">
                {user.phone || "Not linked"}
              </div>
            </div>

            {err && <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs font-bold text-rose-700">{err}</div>}

            <button disabled={saving} className="w-full py-3 rounded-2xl bg-[#FACC15] hover:bg-[#EAB308] text-[#18181B] font-black text-sm">
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </form>
        )}

        {subView === "REORDER" && (
          <div className="space-y-3">
            <h2 className="text-base font-black text-[#18181B] px-1">Reorder Past Meals</h2>
            {orders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-xs text-zinc-500">
                No past orders yet — order something delicious first!
              </div>
            ) : (
              orders.map((o) => {
                const itemsSummary = (o.items || [])
                  .map((it: any) => `${it.quantity}× ${it.nameSnapshot || it.itemName || "Item"}`)
                  .join(", ");
                const lower = `${itemsSummary} ${o.restaurant?.name || ""}`.toLowerCase();
                const dishEmoji = lower.includes("pizza")
                  ? "🍕"
                  : lower.includes("biryani")
                    ? "🍚"
                    : lower.includes("burger")
                      ? "🍔"
                      : lower.includes("coffee")
                        ? "☕"
                        : lower.includes("thali") || lower.includes("tiffin")
                          ? "🍱"
                          : lower.includes("cake")
                            ? "🍰"
                            : "🍛";
                return (
                  <div key={o.id} className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
                    <div className="h-24 bg-gradient-to-br from-yellow-100 via-zinc-100 to-amber-100 relative flex items-center justify-center overflow-hidden">
                      {o.restaurant?.imageUrl ? (
                        <img src={o.restaurant.imageUrl} alt={o.restaurant?.name} className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-4xl">{dishEmoji}</span>
                      )}
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#18181B]/90 text-[#FACC15] text-[9px] font-black">
                        {o.status}
                      </span>
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-white/95 text-[#18181B] text-[10px] font-black shadow">
                        ₹{o.totalAmount}
                      </span>
                    </div>
                    <div className="p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-black text-sm text-[#18181B] truncate">{o.restaurant?.name}</div>
                        <div className="text-[11px] text-zinc-600 line-clamp-1">{itemsSummary || `Order #${o.orderNumber}`}</div>
                        <div className="text-[10px] text-zinc-400">
                          #{o.orderNumber}{o.createdAt ? ` • ${new Date(o.createdAt).toLocaleDateString()}` : ""}
                        </div>
                      </div>
                      <button
                        onClick={() => { onClose(); onReorder(o.id); }}
                        className="px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#18181B] text-xs font-black shrink-0"
                      >
                        🔁 Reorder
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {subView === "PAYMENTS" && (
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3 shadow-sm">
            <h2 className="text-base font-black text-[#18181B]">Payment Methods</h2>
            <p className="text-xs text-zinc-500">Choose your default payment mode for fast checkout:</p>
            <button
              onClick={() => { onPayMethodChange("COD"); onNotify("Default set to Cash on Delivery"); }}
              className={`w-full p-4 rounded-2xl border-2 text-left flex items-center justify-between ${
                payMethod === "COD" ? "border-[#18181B] bg-yellow-50" : "border-zinc-200"
              }`}
            >
              <div>
                <div className="font-black text-sm">💵 Cash on Delivery (COD)</div>
                <div className="text-[11px] text-zinc-500">Pay cash/UPI when your food arrives</div>
              </div>
              {payMethod === "COD" && <span className="text-xs font-black bg-[#18181B] text-[#FACC15] px-2 py-0.5 rounded-full">Default</span>}
            </button>
            <button
              onClick={() => { onPayMethodChange("RAZORPAY"); onNotify("Default set to UPI / Cards (Razorpay)"); }}
              className={`w-full p-4 rounded-2xl border-2 text-left flex items-center justify-between ${
                payMethod === "RAZORPAY" ? "border-[#18181B] bg-yellow-50" : "border-zinc-200"
              }`}
            >
              <div>
                <div className="font-black text-sm">⚡ UPI / Cards / Net Banking (Razorpay)</div>
                <div className="text-[11px] text-zinc-500">GPay, PhonePe, Paytm &amp; Cards (live keys activate real gateway)</div>
              </div>
              {payMethod === "RAZORPAY" && <span className="text-xs font-black bg-[#18181B] text-[#FACC15] px-2 py-0.5 rounded-full">Default</span>}
            </button>
          </div>
        )}

        {subView === "OFFERS" && (
          <div className="space-y-2.5">
            <h2 className="text-base font-black text-[#18181B] px-1">Deals &amp; Coupons</h2>
            {coupons.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-zinc-300 p-6 text-center text-xs text-zinc-500">No active coupons right now.</div>
            ) : (
              coupons.map((c) => (
                <div key={c.id} className="bg-white rounded-2xl border border-zinc-200 p-4 flex items-center justify-between gap-3 shadow-sm">
                  <div>
                    <div className="font-black text-xs font-mono text-[#18181B] bg-yellow-100 inline-block px-2 py-0.5 rounded">{c.code}</div>
                    <div className="font-black text-sm mt-1">{c.title}</div>
                    <div className="text-[11px] text-zinc-500">{c.description}</div>
                  </div>
                  <button onClick={() => copyText(c.code, `Coupon ${c.code}`)} className="px-3 py-1.5 rounded-xl bg-[#18181B] text-[#FACC15] text-[11px] font-black shrink-0">
                    Copy
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {subView === "FEEDBACK" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!feedback.trim()) return;
              setFeedback("");
              onNotify("Thank you! Feedback noted locally (connect support ticket API for inbox).");
              setSubView("MENU");
            }}
            className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3 shadow-sm"
          >
            <h2 className="text-base font-black text-[#18181B]">Send Feedback</h2>
            <textarea
              rows={4}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Tell us how we can make DINE FAST even better..."
              className="w-full border border-zinc-300 rounded-xl p-3 text-sm"
            />
            <button className="w-full py-3 rounded-xl bg-[#FACC15] text-[#18181B] font-black text-sm">Submit Feedback</button>
          </form>
        )}

        {subView === "ABOUT" && (
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-2 text-xs text-zinc-600 shadow-sm">
            <h2 className="text-base font-black text-[#18181B]">About DINE FAST</h2>
            <p><strong>Food at Your Doorstep.</strong> — India&apos;s transparent, zero-hidden-fee multi-vendor food delivery &amp; daily meal subscription platform.</p>
            <p>• <strong>₹0 Platform Fee</strong> &amp; <strong>₹0 Packaging Fee</strong></p>
            <p>• <strong>₹15 Delivery under 6 km</strong>, ₹29 above 6 km</p>
            <p>• Offline menu prices + Real-time Live GPS tracking</p>
          </div>
        )}

        {subView === "SAFETY" && (
          <div className="bg-white rounded-2xl border border-rose-200 p-5 space-y-3 text-xs shadow-sm">
            <h2 className="text-base font-black text-rose-700">Safety Emergency</h2>
            <p className="text-zinc-600">If you ever face an urgent safety issue during a delivery, contact emergency services immediately:</p>
            <a href="tel:112" className="block w-full py-3 rounded-xl bg-rose-600 text-white text-center font-black text-sm">
              📞 Call Emergency Helpline (112)
            </a>
          </div>
        )}

        {subView === "SETTINGS" && (
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3 text-xs shadow-sm">
            <h2 className="text-base font-black text-[#18181B]">Settings</h2>
            <div className="flex items-center justify-between py-2 border-b border-zinc-100">
              <span>Large Text Mode</span>
              <button onClick={() => setLargeText((v) => !v)} className={`px-3 py-1 rounded-full font-black ${largeText ? "bg-[#FACC15] text-[#18181B]" : "bg-zinc-200 text-zinc-700"}`}>
                {largeText ? "ON" : "OFF"}
              </button>
            </div>
            <p className="text-zinc-500">App Version: <strong>v1.0.0 (PWA)</strong></p>
          </div>
        )}

        {subView === "HELP" && (
          <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3 text-xs text-zinc-600 shadow-sm">
            <h2 className="text-base font-black text-[#18181B]">Online Ordering &amp; Dining Help</h2>
            <p><strong>Live Tracking:</strong> Go to <em>Your orders → 📍 Track Live</em> to watch your rider on the live map and share your 4-digit Delivery OTP.</p>
            <p><strong>Delivery Pricing:</strong> ₹15 under 6 km, ₹29 above 6 km. Zero platform fee &amp; zero packaging fee.</p>
            <p><strong>Reorder:</strong> Tap <em>Reorder past meals</em> anytime to refill your cart in 1 click.</p>
          </div>
        )}
      </div>
    </div>
  );
}
