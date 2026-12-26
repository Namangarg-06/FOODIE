"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CATEGORY_LABELS,
  DEMO_LISTINGS,
  DemoListing,
  DemoMenuItem,
  ListingCategory,
} from "@/data/demo-preview";

interface CartEntry {
  listingId: string;
  listingName: string;
  item: DemoMenuItem;
  qty: number;
}

function ExploreContent() {
  const params = useSearchParams();
  const initialCat = (params.get("category") as ListingCategory | "ALL") || "ALL";
  const initialZone = params.get("zone") || "ALL";

  const [category, setCategory] = useState<ListingCategory | "ALL">(
    Object.keys(CATEGORY_LABELS).includes(initialCat) ? initialCat : "ALL",
  );
  const [zone, setZone] = useState<string>(initialZone);
  const [vegOnly, setVegOnly] = useState<boolean>(false);
  const [query, setQuery] = useState<string>("");
  const [selected, setSelected] = useState<DemoListing | null>(null);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [showCart, setShowCart] = useState<boolean>(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_LISTINGS.filter((l) => {
      if (category !== "ALL" && l.category !== category) return false;
      if (zone !== "ALL" && l.zone !== zone) return false;
      if (vegOnly && !l.isPureVeg) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.cuisines.some((c) => c.toLowerCase().includes(q)) ||
        l.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [category, zone, vegOnly, query]);

  const addToCart = (listing: DemoListing, item: DemoMenuItem) => {
    setCart((prev) => {
      if (prev.length > 0 && prev[0].listingId !== listing.id) {
        const ok = window.confirm(
          `Your cart has items from "${prev[0].listingName}". Replace cart with "${listing.name}"?`,
        );
        if (!ok) return prev;
        return [{ listingId: listing.id, listingName: listing.name, item, qty: 1 }];
      }
      const existing = prev.find((c) => c.item.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.item.id === item.id ? { ...c, qty: c.qty + 1 } : c,
        );
      }
      return [...prev, { listingId: listing.id, listingName: listing.name, item, qty: 1 }];
    });
  };

  const updateQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.item.id === itemId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0),
    );
  };

  const subtotal = cart.reduce((sum, c) => sum + c.item.price * c.qty, 0);
  const deliveryFee = subtotal > 0 ? 25 : 0;
  const platformFee = subtotal > 0 ? 5 : 0;
  const tax = Math.round(subtotal * 0.05 * 100) / 100;
  const total = Math.round((subtotal + deliveryFee + platformFee + tax) * 100) / 100;
  const itemCount = cart.reduce((sum, c) => sum + c.qty, 0);

  return (
    <div className="max-w-6xl mx-auto px-5 py-8 space-y-6 pb-28">
      <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 text-xs text-amber-950 flex flex-wrap justify-between gap-2">
        <span>
          <strong>DEMO PREVIEW CATALOG:</strong> Below listings are clearly labeled sample previews so you can test Cafes, Restaurants, Cloud Kitchens, Mess &amp; Tiffin UI without PostgreSQL. No fake ratings or real orders are created.
        </span>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Explore Food, Cafes &amp; Mess in Indore
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Vijay Nagar &amp; Bhawarkua pilot zones — tap any card to view menus or weekly/monthly tiffin plans.
          </p>
        </div>
        <button
          onClick={() => setShowCart(true)}
          className="px-4 py-2.5 rounded-xl bg-zinc-800 text-white text-sm font-semibold self-start hover:bg-zinc-950"
        >
          Cart ({itemCount}) • ₹{total}
        </button>
      </div>

      {/* Filters */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="grid md:grid-cols-4 gap-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search cafes, mess, poha, coffee, thali..."
            className="md:col-span-2 border border-slate-300 rounded-xl px-4 py-2.5 text-sm bg-white"
          />
          <select
            value={zone}
            onChange={(e) => setZone(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
          >
            <option value="ALL">All Pilot Zones</option>
            <option value="Vijay Nagar">Vijay Nagar</option>
            <option value="Bhawarkua">Bhawarkua</option>
          </select>
          <label className="flex items-center gap-2 border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white cursor-pointer">
            <input
              type="checkbox"
              checked={vegOnly}
              onChange={(e) => setVegOnly(e.target.checked)}
            />
            <span className="font-medium text-emerald-800">Pure Veg Only</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {(Object.keys(CATEGORY_LABELS) as (ListingCategory | "ALL")[]).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                category === cat
                  ? "bg-zinc-800 text-white"
                  : "bg-white border border-zinc-300 text-zinc-700 hover:border-zinc-800"
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Listings Grid */}
      {filtered.length === 0 ? (
        <div className="border border-dashed border-slate-300 rounded-2xl p-12 text-center text-sm text-slate-500">
          No preview listings matched your filters. Try clearing search or changing category.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((l) => (
            <div
              key={l.id}
              onClick={() => setSelected(l)}
              className="border border-zinc-200 rounded-2xl overflow-hidden bg-white hover:shadow-md hover:border-zinc-700 transition cursor-pointer flex flex-col"
            >
              <div className={`h-32 bg-gradient-to-br ${l.accentBg} flex items-center justify-between px-6`}>
                <span className="text-5xl">{l.emoji}</span>
                <span className="px-2.5 py-1 rounded-full bg-white/90 text-[11px] font-bold text-slate-800 border border-slate-200">
                  {CATEGORY_LABELS[l.category]}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-bold text-base text-slate-900">{l.name}</h2>
                    {l.isPureVeg && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        VEG
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{l.tagline}</p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {l.cuisines.map((c) => (
                      <span key={c} className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                  <span>{l.zone} • ~{l.etaMins} min</span>
                  <span className="font-semibold text-zinc-800">View Menu →</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Selected Restaurant / Cafe / Mess Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-zinc-600">
                  {CATEGORY_LABELS[selected.category]} • {selected.zone} • DEMO PREVIEW
                </div>
                <h2 className="text-2xl font-extrabold mt-1">{selected.name}</h2>
                <p className="text-sm text-slate-600">{selected.tagline}</p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="px-3 py-1.5 rounded-lg border text-xs font-semibold"
              >
                Close ✕
              </button>
            </div>

            {selected.plans && selected.plans.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-bold text-sm text-slate-900">
                  Weekly &amp; Monthly Meal Subscription Plans
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {selected.plans.map((p) => (
                    <div key={p.id} className="border border-zinc-300 bg-zinc-100/70 rounded-2xl p-4 space-y-1">
                      <div className="text-[10px] font-bold text-zinc-700">{p.duration}</div>
                      <div className="font-bold text-sm">{p.name}</div>
                      <div className="text-xs text-slate-600">{p.meals} • {p.skipPolicy}</div>
                      <div className="text-lg font-extrabold pt-1">₹{p.price}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <h3 className="font-bold text-sm text-slate-900">Menu Items</h3>
              {selected.items.map((item) => (
                <div key={item.id} className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`h-3 w-3 rounded-sm border flex items-center justify-center ${item.isVeg ? "border-emerald-700" : "border-rose-700"}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${item.isVeg ? "bg-emerald-700" : "bg-rose-700"}`} />
                      </span>
                      <span className="font-semibold text-sm">{item.name}</span>
                      {item.badge && (
                        <span className="text-[10px] bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded font-semibold">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
                    <div className="font-bold text-sm mt-1">₹{item.price}</div>
                  </div>
                  <button
                    onClick={() => addToCart(selected, item)}
                    className="px-3.5 py-1.5 rounded-lg bg-zinc-800 text-white text-xs font-semibold shrink-0 hover:bg-zinc-950"
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Cart Drawer / Modal */}
      {showCart && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-extrabold">Your Preview Cart</h2>
              <button onClick={() => setShowCart(false)} className="px-2.5 py-1 border rounded text-xs">
                Close ✕
              </button>
            </div>
            {cart.length === 0 ? (
              <p className="text-sm text-slate-500">Your cart is empty. Add items from any cafe, restaurant, or mess.</p>
            ) : (
              <>
                <div className="text-xs text-slate-500">From: <strong>{cart[0].listingName}</strong></div>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {cart.map((c) => (
                    <div key={c.item.id} className="flex justify-between items-center text-sm border-b pb-2">
                      <div>
                        <div className="font-medium">{c.item.name}</div>
                        <div className="text-xs text-slate-500">₹{c.item.price} × {c.qty}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateQty(c.item.id, -1)} className="w-6 h-6 border rounded font-bold">-</button>
                        <span className="text-xs font-bold">{c.qty}</span>
                        <button onClick={() => updateQty(c.item.id, 1)} className="w-6 h-6 border rounded font-bold">+</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-xs space-y-1 pt-2 border-t">
                  <div className="flex justify-between"><span>Item Subtotal</span><span>₹{subtotal}</span></div>
                  <div className="flex justify-between"><span>Delivery Fee (illustrative)</span><span>₹{deliveryFee}</span></div>
                  <div className="flex justify-between"><span>Platform Fee (illustrative)</span><span>₹{platformFee}</span></div>
                  <div className="flex justify-between"><span>GST 5% (illustrative Sec 9(5))</span><span>₹{tax}</span></div>
                  <div className="flex justify-between font-bold text-sm pt-2 border-t"><span>Total Payable</span><span>₹{total}</span></div>
                </div>
                <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 text-[11px]">
                  Demo preview only — connect Backend API (`4000`), PostgreSQL &amp; Razorpay Test Mode to place real verified orders.
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="max-w-6xl mx-auto px-5 py-12 text-sm text-slate-500">Loading preview catalog...</div>}>
      <ExploreContent />
    </Suspense>
  );
}
