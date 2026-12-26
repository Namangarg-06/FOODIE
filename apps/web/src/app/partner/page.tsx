"use client";

import React, { useState } from "react";
import Link from "next/link";

interface PartnerOrder {
  id: string;
  customer: string;
  items: string;
  amount: number;
  status: "NEW" | "PREPARING" | "READY" | "REJECTED";
  placedAgo: string;
}

interface MenuItemPreview {
  id: string;
  name: string;
  category: string;
  price: number;
  isVeg: boolean;
  available: boolean;
}

const INITIAL_ORDERS: PartnerOrder[] = [
  {
    id: "BR-DEMO-101",
    customer: "Aarav (Vijay Nagar)",
    items: "2× Indori Poha Combo, 1× Masala Chai",
    amount: 240,
    status: "NEW",
    placedAgo: "2 min ago",
  },
  {
    id: "BR-DEMO-102",
    customer: "Neha (Scheme 54)",
    items: "1× Deluxe Veg Thali",
    amount: 199,
    status: "PREPARING",
    placedAgo: "11 min ago",
  },
];

const INITIAL_MENU: MenuItemPreview[] = [
  { id: "m1", name: "Deluxe Veg Thali", category: "Main Course", price: 199, isVeg: true, available: true },
  { id: "m2", name: "Indori Poha Combo", category: "Breakfast", price: 95, isVeg: true, available: true },
  { id: "m3", name: "Cold Coffee (Classic)", category: "Beverages", price: 120, isVeg: true, available: true },
  { id: "m4", name: "Dal Tadka & Jeera Rice", category: "Combos", price: 155, isVeg: true, available: false },
];

export default function PartnerPortalPage() {
  const [isOpen, setIsOpen] = useState(true);
  const [tab, setTab] = useState<"ORDERS" | "MENU" | "SUBSCRIPTIONS">("ORDERS");
  const [orders, setOrders] = useState<PartnerOrder[]>(INITIAL_ORDERS);
  const [menu, setMenu] = useState<MenuItemPreview[]>(INITIAL_MENU);
  const [newDish, setNewDish] = useState("");
  const [newPrice, setNewPrice] = useState("");

  const updateOrder = (id: string, status: PartnerOrder["status"]) => {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
  };

  const toggleItem = (id: string) => {
    setMenu((prev) =>
      prev.map((m) => (m.id === id ? { ...m, available: !m.available } : m)),
    );
  };

  const addDish = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newDish.trim();
    const price = Number(newPrice);
    if (!trimmed || Number.isNaN(price) || price <= 0) return;
    setMenu((prev) => [
      {
        id: `m-${Date.now()}`,
        name: trimmed,
        category: "Specials",
        price,
        isVeg: true,
        available: true,
      },
      ...prev,
    ]);
    setNewDish("");
    setNewPrice("");
  };

  const newCount = orders.filter((o) => o.status === "NEW").length;
  const preparingCount = orders.filter((o) => o.status === "PREPARING").length;
  const readyCount = orders.filter((o) => o.status === "READY").length;

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-5 py-6 space-y-6">
      {/* Header */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl md:text-2xl font-extrabold text-zinc-900">
              Restaurant &amp; Mess Partner Portal
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600 text-[11px] font-semibold border border-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-zinc-400" />
              Sample Preview
            </span>
          </div>
          <p className="text-xs text-zinc-500">
            Browser preview of <code className="font-mono">apps/restaurant_app</code> — interactive UI only (no real DB writes).
          </p>
        </div>
        <button
          onClick={() => setIsOpen((v) => !v)}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition self-start ${
            isOpen
              ? "bg-zinc-900 text-white border-zinc-900"
              : "bg-zinc-100 text-zinc-600 border-zinc-300"
          }`}
        >
          {isOpen ? "● Kitchen Accepting Orders" : "○ Kitchen Temporarily Closed"}
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "New Orders", value: newCount },
          { label: "Preparing", value: preparingCount },
          { label: "Ready for Pickup", value: readyCount },
          { label: "Active Menu Items", value: menu.filter((m) => m.available).length },
        ].map((k) => (
          <div key={k.label} className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm">
            <div className="text-xs text-zinc-500">{k.label}</div>
            <div className="text-2xl font-extrabold text-zinc-900 mt-1">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-zinc-200 pb-2">
        {(["ORDERS", "MENU", "SUBSCRIPTIONS"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === t
                ? "bg-zinc-800 text-white"
                : "bg-white border border-zinc-200 text-zinc-600 hover:border-zinc-500"
            }`}
          >
            {t === "ORDERS" ? `Orders (${newCount} New)` : t === "MENU" ? "Menu" : "Mess & Tiffin"}
          </button>
        ))}
      </div>

      {tab === "ORDERS" && (
        <div className="space-y-3">
          {orders.map((o) => (
            <div
              key={o.id}
              className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm text-zinc-900">#{o.id}</span>
                  <span className="px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-[10px] font-bold text-zinc-700">
                    {o.status}
                  </span>
                  <span className="text-[11px] text-zinc-400">{o.placedAgo}</span>
                </div>
                <div className="text-sm font-medium text-zinc-800">{o.items}</div>
                <div className="text-xs text-zinc-500">
                  {o.customer} • ₹{o.amount}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {o.status === "NEW" && (
                  <>
                    <button
                      onClick={() => updateOrder(o.id, "REJECTED")}
                      className="px-4 py-2 rounded-xl border border-zinc-300 text-xs font-bold text-zinc-700 hover:bg-zinc-100"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => updateOrder(o.id, "PREPARING")}
                      className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800"
                    >
                      Accept Order
                    </button>
                  </>
                )}
                {o.status === "PREPARING" && (
                  <button
                    onClick={() => updateOrder(o.id, "READY")}
                    className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800"
                  >
                    Mark Ready for Pickup
                  </button>
                )}
                {(o.status === "READY" || o.status === "REJECTED") && (
                  <button
                    onClick={() => updateOrder(o.id, "NEW")}
                    className="px-3 py-1.5 rounded-xl border border-zinc-200 text-[11px] font-semibold text-zinc-500"
                  >
                    Reset Preview
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "MENU" && (
        <div className="space-y-4">
          <form
            onSubmit={addDish}
            className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-wrap gap-2.5"
          >
            <input
              value={newDish}
              onChange={(e) => setNewDish(e.target.value)}
              placeholder="New dish name (e.g. Paneer Roll)"
              className="flex-1 min-w-[200px] border border-zinc-300 rounded-xl px-3.5 py-2 text-sm bg-zinc-50"
            />
            <input
              type="number"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="Price (₹)"
              className="w-32 border border-zinc-300 rounded-xl px-3.5 py-2 text-sm bg-zinc-50"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800"
            >
              + Add Dish
            </button>
          </form>
          <div className="grid sm:grid-cols-2 gap-3">
            {menu.map((m) => (
              <div
                key={m.id}
                className="bg-white border border-zinc-200 rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-sm text-zinc-900">{m.name}</div>
                  <div className="text-xs text-zinc-500">
                    {m.category} • ₹{m.price}
                  </div>
                </div>
                <button
                  onClick={() => toggleItem(m.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border ${
                    m.available
                      ? "bg-zinc-900 text-white border-zinc-900"
                      : "bg-zinc-100 text-zinc-500 border-zinc-300"
                  }`}
                >
                  {m.available ? "In Stock" : "Paused"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "SUBSCRIPTIONS" && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-3">
          <h2 className="font-bold text-base text-zinc-900">
            Daily Mess &amp; Tiffin Kitchen Schedule (Preview)
          </h2>
          <p className="text-xs text-zinc-600">
            Connect PostgreSQL &amp; NestJS API (`4000`) to see live daily meal counts, skipped meals before cutoff, and paused subscriptions.
          </p>
          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4">
              <div className="text-xs font-bold text-zinc-700">Lunch Slot • 12:30 PM – 2:00 PM</div>
              <div className="text-[11px] text-zinc-500 mt-1">Sample Menu: 4 Roti, Dal Fry, Mix Veg, Rice</div>
            </div>
            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4">
              <div className="text-xs font-bold text-zinc-700">Dinner Slot • 7:30 PM – 9:30 PM</div>
              <div className="text-[11px] text-zinc-500 mt-1">Sample Menu: 4 Roti, Matar Paneer, Jeera Rice</div>
            </div>
          </div>
        </div>
      )}

      <div className="text-xs text-zinc-500 flex flex-wrap gap-4 pt-2">
        <Link href="/" className="hover:text-zinc-900 underline">← Customer App</Link>
        <Link href="/rider" className="hover:text-zinc-900 underline">Open Delivery Partner →</Link>
        <a href="http://localhost:3000" target="_blank" rel="noreferrer" className="hover:text-zinc-900 underline">
          Open Admin Dashboard (3000) →
        </a>
      </div>
    </div>
  );
}
