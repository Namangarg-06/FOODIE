"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CATEGORY_LABELS,
  DEMO_LISTINGS,
  DemoListing,
  DemoMenuItem,
  ListingCategory,
} from "@/data/demo-preview";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/v1";

interface CartEntry {
  listingId: string;
  listingName: string;
  item: DemoMenuItem;
  qty: number;
}

interface ApiBranch {
  branchName?: string;
  city?: string;
  isOpen?: boolean;
}

interface ApiRestaurant {
  id: string;
  name: string;
  description?: string | null;
  restaurantType?: string;
  cuisines?: string[];
  isPureVeg?: boolean;
  prepTimeMins?: number;
  minOrderAmount?: string | number;
  branches?: ApiBranch[];
}

interface ApiMenuItem {
  id: string;
  name: string;
  description?: string | null;
  basePrice?: string | number;
  discountedPrice?: string | number | null;
  foodType?: string;
  isAvailable?: boolean;
  isBestseller?: boolean;
}

interface ApiMenuCategory {
  id: string;
  name: string;
  menuItems?: ApiMenuItem[];
}

function mapRestaurantType(type?: string): ListingCategory {
  if (type === "CAFE") return "CAFE";
  if (type === "CLOUD_KITCHEN") return "CLOUD_KITCHEN";
  if (type === "MESS" || type === "TIFFIN_SERVICE" || type === "HOME_KITCHEN") {
    return "MESS_TIFFIN";
  }
  return "RESTAURANT";
}

function categoryEmoji(cat: ListingCategory): string {
  if (cat === "CAFE") return "☕";
  if (cat === "CLOUD_KITCHEN") return "🥡";
  if (cat === "MESS_TIFFIN") return "🍱";
  return "🍛";
}

const CRAVING_TILES: { key: ListingCategory | "ALL"; label: string; emoji: string }[] = [
  { key: "ALL", label: "All", emoji: "🍽️" },
  { key: "RESTAURANT", label: "Restaurants", emoji: "🍛" },
  { key: "CAFE", label: "Cafes", emoji: "☕" },
  { key: "CLOUD_KITCHEN", label: "Bowls & Rolls", emoji: "🥡" },
  { key: "MESS_TIFFIN", label: "Mess & Tiffin", emoji: "🍱" },
];

function FoodHomeInner() {
  const params = useSearchParams();
  const initialCat = (params.get("category") as ListingCategory | "ALL") || "ALL";
  const initialZone = params.get("zone") || "ALL";
  const searchRef = useRef<HTMLInputElement>(null);
  const tiffinRef = useRef<HTMLElement>(null);

  const [category, setCategory] = useState<ListingCategory | "ALL">(
    Object.keys(CATEGORY_LABELS).includes(initialCat) ? initialCat : "ALL",
  );
  const [zone, setZone] = useState<string>(initialZone);
  const [vegOnly, setVegOnly] = useState<boolean>(false);
  const [fastOnly, setFastOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<"DEFAULT" | "ETA" | "MIN_ORDER">("DEFAULT");
  const [query, setQuery] = useState<string>("");

  const [selected, setSelected] = useState<DemoListing | null>(null);
  const [loadingMenu, setLoadingMenu] = useState<boolean>(false);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [showCart, setShowCart] = useState<boolean>(false);

  const [customerName, setCustomerName] = useState<string>("");
  const [deliveryAddress, setDeliveryAddress] = useState<string>("");
  const [payMethod, setPayMethod] = useState<"COD" | "ONLINE_DEMO">("COD");
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [activeOrder, setActiveOrder] = useState<{
    id: string;
    restaurant: string;
    total: number;
    address: string;
    payMethod: "COD" | "ONLINE_DEMO";
    step: number;
    otp: string;
  } | null>(null);

  const [dataSource, setDataSource] = useState<"LOADING" | "LIVE" | "PREVIEW">("LOADING");
  const [liveListings, setLiveListings] = useState<DemoListing[]>([]);
  const [sourceNote, setSourceNote] = useState<string>("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);

    async function loadLiveRestaurants() {
      try {
        const res = await fetch(`${API_BASE}/restaurants?limit=50`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const rows: ApiRestaurant[] = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json)
            ? json
            : [];

        if (rows.length > 0) {
          const mapped: DemoListing[] = rows.map((r) => {
            const cat = mapRestaurantType(r.restaurantType);
            const branch = r.branches?.[0];
            const zoneLabel = branch?.branchName || branch?.city || "Indore";
            return {
              id: r.id,
              name: r.name,
              category: cat,
              zone: zoneLabel as DemoListing["zone"],
              cuisines: r.cuisines?.length ? r.cuisines : [CATEGORY_LABELS[cat]],
              isPureVeg: Boolean(r.isPureVeg),
              etaMins: r.prepTimeMins ?? 30,
              minOrder: Number(r.minOrderAmount ?? 0),
              tagline: r.description || "Verified BiteRoute kitchen",
              accentBg: "from-zinc-100 to-zinc-200",
              emoji: categoryEmoji(cat),
              items: [],
            };
          });
          setLiveListings(mapped);
          setDataSource("LIVE");
          setSourceNote("Connected to live NestJS API & PostgreSQL.");
          return;
        }
        setDataSource("PREVIEW");
        setSourceNote("API connected, no approved kitchens yet — showing sample UI preview.");
      } catch {
        setDataSource("PREVIEW");
        setSourceNote("Backend offline — sample UI preview (no real orders created).");
      } finally {
        clearTimeout(timer);
      }
    }

    loadLiveRestaurants();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  const openListing = async (listing: DemoListing) => {
    setMenuError(null);
    setSelected(listing);
    if (dataSource !== "LIVE") return;

    setLoadingMenu(true);
    try {
      const res = await fetch(`${API_BASE}/menus/restaurant/${listing.id}`);
      if (!res.ok) throw new Error(`Menu request failed (HTTP ${res.status})`);
      const json = await res.json();
      const categories: ApiMenuCategory[] = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json)
          ? json
          : [];
      const liveItems: DemoMenuItem[] = categories.flatMap((cat) =>
        (cat.menuItems ?? [])
          .filter((item) => item.isAvailable !== false)
          .map((item) => ({
            id: item.id,
            name: item.name,
            description: item.description || cat.name,
            price: Number(item.discountedPrice ?? item.basePrice ?? 0),
            isVeg: item.foodType === "VEG",
            badge: item.isBestseller ? "Bestseller" : undefined,
          })),
      );
      setSelected({ ...listing, items: liveItems });
    } catch (err) {
      setMenuError(err instanceof Error ? err.message : "Could not load live menu.");
    } finally {
      setLoadingMenu(false);
    }
  };

  const activeListings = dataSource === "LIVE" ? liveListings : DEMO_LISTINGS;

  const zoneOptions = useMemo(() => {
    const set = new Set<string>(["Vijay Nagar", "Bhawarkua"]);
    activeListings.forEach((l) => set.add(String(l.zone)));
    return Array.from(set);
  }, [activeListings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = activeListings.filter((l) => {
      if (category !== "ALL" && l.category !== category) return false;
      if (zone !== "ALL" && String(l.zone) !== zone) return false;
      if (vegOnly && !l.isPureVeg) return false;
      if (fastOnly && l.etaMins > 30) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.cuisines.some((c) => c.toLowerCase().includes(q)) ||
        l.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });

    if (sortBy === "ETA") return [...result].sort((a, b) => a.etaMins - b.etaMins);
    if (sortBy === "MIN_ORDER") return [...result].sort((a, b) => a.minOrder - b.minOrder);
    return result;
  }, [activeListings, category, zone, vegOnly, fastOnly, sortBy, query]);

  const tiffinListings = useMemo(
    () => activeListings.filter((l) => l.category === "MESS_TIFFIN"),
    [activeListings],
  );

  const featuredDishes = useMemo(() => {
    const list: { listing: DemoListing; item: DemoMenuItem }[] = [];
    DEMO_LISTINGS.forEach((l) => {
      l.items.slice(0, 1).forEach((item) => list.push({ listing: l, item }));
    });
    return dataSource === "PREVIEW" ? list : [];
  }, [dataSource]);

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

  const ORDER_STEPS = [
    "Order Placed",
    "Restaurant Accepted",
    "Preparing Food",
    "Rider Assigned",
    "Picked Up",
    "Delivered",
  ];

  const handlePlacePreviewOrder = () => {
    setCheckoutError(null);
    if (!customerName.trim() || !deliveryAddress.trim()) {
      setCheckoutError("Please enter your name and delivery address to preview checkout.");
      return;
    }
    if (cart.length === 0) return;
    const orderId = `BR-DEMO-${Math.floor(1000 + Math.random() * 9000)}`;
    const otp = String(Math.floor(1000 + Math.random() * 9000));
    setActiveOrder({
      id: orderId,
      restaurant: cart[0].listingName,
      total,
      address: deliveryAddress.trim(),
      payMethod,
      step: 0,
      otp,
    });
    setCart([]);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-5 pt-4 pb-32 space-y-6">
      {/* 1. App-Style Location + Search Top Strip (like Swiggy / Zomato start screen) */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-3.5 md:p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-9 w-9 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center text-base shrink-0">
              📍
            </span>
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Delivering to
              </div>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                aria-label="Select delivery zone"
                className="font-extrabold text-sm text-zinc-900 bg-transparent focus:outline-none cursor-pointer pr-2"
              >
                <option value="ALL">Indore (All Pilot Zones)</option>
                {zoneOptions.map((z) => (
                  <option key={z} value={z}>
                    {z}, Indore
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {dataSource === "LIVE" ? (
              <span
                title={sourceNote}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900 text-white text-[11px] font-semibold"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Live DB
              </span>
            ) : (
              <span
                title={sourceNote || "Checking backend API..."}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-600 text-[11px] font-semibold border border-zinc-300"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-zinc-400" />
                {dataSource === "LOADING" ? "Connecting..." : "Sample Preview"}
              </span>
            )}
            <button
              onClick={() => setShowCart(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-zinc-800 text-white text-xs font-semibold hover:bg-zinc-950 transition"
            >
              🛒 Cart ({itemCount})
            </button>
          </div>
        </div>

        {/* Full-Width Search Input */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 text-sm">
              🔍
            </span>
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Search for "poha", "coffee", "thali", "mess" or restaurant...'
              className="w-full border border-zinc-300 rounded-xl pl-10 pr-9 py-2.5 text-sm bg-zinc-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-400"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-400 hover:text-zinc-700"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
          <button
            onClick={() => setVegOnly((v) => !v)}
            className={`px-3 py-2.5 rounded-xl border text-xs font-bold whitespace-nowrap transition ${
              vegOnly
                ? "bg-emerald-50 border-emerald-700 text-emerald-800"
                : "bg-zinc-50 border-zinc-300 text-zinc-700 hover:border-zinc-700"
            }`}
          >
            ● VEG
          </button>
        </div>
      </section>

      {/* 2. Dual Mode Banner Cards (like Swiggy Food / Instamart entry tiles) */}
      <section className="grid sm:grid-cols-2 gap-3.5">
        <button
          onClick={() => {
            setCategory("ALL");
            setQuery("");
          }}
          className="text-left bg-gradient-to-br from-zinc-900 to-zinc-700 text-white rounded-2xl p-5 flex items-center justify-between gap-4 hover:opacity-95 transition shadow-sm"
        >
          <div className="space-y-1">
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/15 text-zinc-100">
              Fast Delivery
            </span>
            <h2 className="text-lg md:text-xl font-extrabold">Order Food Now</h2>
            <p className="text-xs text-zinc-300">
              Local restaurants, cafes &amp; cloud kitchens in Indore
            </p>
          </div>
          <span className="text-4xl md:text-5xl shrink-0">🍛</span>
        </button>

        <button
          onClick={() => {
            setCategory("MESS_TIFFIN");
            tiffinRef.current?.scrollIntoView({ behavior: "smooth" });
          }}
          className="text-left bg-gradient-to-br from-zinc-100 to-zinc-200 border border-zinc-300 text-zinc-900 rounded-2xl p-5 flex items-center justify-between gap-4 hover:border-zinc-600 transition shadow-sm"
        >
          <div className="space-y-1">
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-zinc-800 text-white">
              Pause / Skip Anytime
            </span>
            <h2 className="text-lg md:text-xl font-extrabold">Daily Mess &amp; Tiffins</h2>
            <p className="text-xs text-zinc-600">
              Weekly &amp; monthly student / office meal subscriptions
            </p>
          </div>
          <span className="text-4xl md:text-5xl shrink-0">🍱</span>
        </button>
      </section>

      {/* 3. Horizontal Category Cravings Strip */}
      <section className="space-y-2.5">
        <h2 className="text-sm md:text-base font-extrabold text-zinc-900">
          What&apos;s on your mind?
        </h2>
        <div className="flex gap-3 overflow-x-auto pb-1">
          {CRAVING_TILES.map((c) => {
            const active = category === c.key;
            return (
              <button
                key={c.key}
                onClick={() => setCategory(c.key)}
                className="flex flex-col items-center gap-1.5 shrink-0 w-20 group"
              >
                <div
                  className={`h-16 w-16 rounded-2xl flex items-center justify-center text-3xl border transition ${
                    active
                      ? "bg-zinc-800 border-zinc-900 shadow-sm scale-[1.03]"
                      : "bg-white border-zinc-200 group-hover:border-zinc-500"
                  }`}
                >
                  {c.emoji}
                </div>
                <span
                  className={`text-[11px] font-semibold text-center leading-tight ${
                    active ? "text-zinc-950 font-bold" : "text-zinc-600"
                  }`}
                >
                  {c.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Quick Filter & Sort Pills */}
      <section className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setFastOnly((v) => !v)}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
            fastOnly
              ? "bg-zinc-800 text-white border-zinc-800"
              : "bg-white text-zinc-700 border-zinc-300 hover:border-zinc-700"
          }`}
        >
          ⚡ Under 30 min
        </button>
        <button
          onClick={() => setSortBy((s) => (s === "ETA" ? "DEFAULT" : "ETA"))}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
            sortBy === "ETA"
              ? "bg-zinc-800 text-white border-zinc-800"
              : "bg-white text-zinc-700 border-zinc-300 hover:border-zinc-700"
          }`}
        >
          Fastest Delivery
        </button>
        <button
          onClick={() => setSortBy((s) => (s === "MIN_ORDER" ? "DEFAULT" : "MIN_ORDER"))}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
            sortBy === "MIN_ORDER"
              ? "bg-zinc-800 text-white border-zinc-800"
              : "bg-white text-zinc-700 border-zinc-300 hover:border-zinc-700"
          }`}
        >
          Pocket Friendly
        </button>
        {(category !== "ALL" || vegOnly || fastOnly || zone !== "ALL" || query || sortBy !== "DEFAULT") && (
          <button
            onClick={() => {
              setCategory("ALL");
              setVegOnly(false);
              setFastOnly(false);
              setZone("ALL");
              setQuery("");
              setSortBy("DEFAULT");
            }}
            className="px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap text-zinc-500 hover:text-zinc-900"
          >
            Clear All ✕
          </button>
        )}
      </section>

      {/* 5. Main Restaurants / Cafes / Kitchens / Mess Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg md:text-xl font-extrabold text-zinc-900">
            {category === "ALL"
              ? "Kitchens & Cafes Near You"
              : CATEGORY_LABELS[category]}
            <span className="ml-2 text-xs font-semibold text-zinc-400">
              ({filtered.length})
            </span>
          </h2>
          <Link href="/restaurants" className="text-xs font-semibold text-zinc-600 hover:text-zinc-900">
            Partner With Us →
          </Link>
        </div>

        {filtered.length === 0 ? (
          <div className="border border-dashed border-zinc-300 rounded-2xl p-12 text-center text-sm text-zinc-500 bg-white">
            No kitchens matched your filters. Try clearing search or filters above.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((l) => (
              <div
                key={l.id}
                onClick={() => openListing(l)}
                className="border border-zinc-200 rounded-2xl overflow-hidden bg-white hover:shadow-md hover:border-zinc-700 transition cursor-pointer flex flex-col"
              >
                <div className="h-36 bg-gradient-to-br from-zinc-100 to-zinc-200/90 relative flex items-center justify-center">
                  <span className="text-6xl">{l.emoji}</span>
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[10px] font-bold text-zinc-800 border border-zinc-200 shadow-sm">
                    {CATEGORY_LABELS[l.category]}
                  </span>
                  <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-zinc-900/90 text-white text-[10px] font-bold">
                    ~{l.etaMins} mins
                  </span>
                  {l.isPureVeg && (
                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                      PURE VEG
                    </span>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-extrabold text-base text-zinc-900">{l.name}</h3>
                    <p className="text-xs text-zinc-500 mt-0.5 line-clamp-2">{l.tagline}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {l.cuisines.map((c) => (
                        <span
                          key={c}
                          className="text-[10px] bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded font-medium"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-500 pt-2.5 border-t border-zinc-100">
                    <span>
                      {l.zone} • Min ₹{l.minOrder}
                    </span>
                    <span className="font-bold text-zinc-900">View Menu →</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. Popular Dishes Strip (Preview Mode Quick Add) */}
      {featuredDishes.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold text-zinc-900">Quick Picks to Add</h2>
          <div className="flex gap-3.5 overflow-x-auto pb-2">
            {featuredDishes.map(({ listing, item }) => (
              <div
                key={item.id}
                className="w-60 shrink-0 bg-white border border-zinc-200 rounded-2xl p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{listing.emoji}</span>
                    <span
                      className={`h-3 w-3 rounded-sm border flex items-center justify-center ${
                        item.isVeg ? "border-emerald-700" : "border-rose-700"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          item.isVeg ? "bg-emerald-700" : "bg-rose-700"
                        }`}
                      />
                    </span>
                  </div>
                  <div className="font-bold text-sm text-zinc-900">{item.name}</div>
                  <div className="text-[11px] text-zinc-500 truncate">{listing.name}</div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                  <span className="font-extrabold text-sm text-zinc-900">₹{item.price}</span>
                  <button
                    onClick={() => addToCart(listing, item)}
                    className="px-3 py-1 rounded-lg bg-zinc-800 text-white text-xs font-bold hover:bg-zinc-950"
                  >
                    + ADD
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7. Mess & Tiffin Subscriptions Spotlight */}
      {tiffinListings.length > 0 && (
        <section ref={tiffinRef} className="bg-white border border-zinc-200 rounded-3xl p-5 md:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg md:text-xl font-extrabold text-zinc-900">
                🍱 Mess &amp; Tiffin Subscriptions
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Weekly &amp; monthly plans for students, hostels &amp; offices • Pause/skip before cutoff
              </p>
            </div>
            <Link
              href="/subscriptions"
              className="text-xs font-semibold text-zinc-700 hover:text-zinc-950"
            >
              How Plans Work →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {tiffinListings.map((t) => (
              <div
                key={t.id}
                onClick={() => openListing(t)}
                className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 cursor-pointer hover:border-zinc-700 transition space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="font-bold text-sm text-zinc-900">
                    {t.emoji} {t.name}
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-zinc-200 text-zinc-800">
                    {t.zone}
                  </span>
                </div>
                <p className="text-xs text-zinc-600">{t.tagline}</p>
                {t.plans && t.plans.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {t.plans.map((p) => (
                      <span
                        key={p.id}
                        className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-zinc-300 text-zinc-900"
                      >
                        {p.duration}: ₹{p.price}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Selected Restaurant / Cafe / Mess Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-zinc-500">
                  {CATEGORY_LABELS[selected.category]} • {selected.zone} •{" "}
                  {dataSource === "LIVE" ? "LIVE" : "SAMPLE PREVIEW"}
                </div>
                <h2 className="text-2xl font-extrabold text-zinc-900 mt-1">{selected.name}</h2>
                <p className="text-sm text-zinc-600">{selected.tagline}</p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="px-3 py-1.5 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
              >
                Close ✕
              </button>
            </div>

            {selected.plans && selected.plans.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-bold text-sm text-zinc-900">
                  Weekly &amp; Monthly Meal Subscription Plans
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {selected.plans.map((p) => (
                    <div
                      key={p.id}
                      className="border border-zinc-300 bg-zinc-100/70 rounded-2xl p-4 space-y-1"
                    >
                      <div className="text-[10px] font-bold text-zinc-700">{p.duration}</div>
                      <div className="font-bold text-sm text-zinc-900">{p.name}</div>
                      <div className="text-xs text-zinc-600">
                        {p.meals} • {p.skipPolicy}
                      </div>
                      <div className="text-lg font-extrabold text-zinc-900 pt-1">₹{p.price}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <h3 className="font-bold text-sm text-zinc-900">Menu Items</h3>
              {loadingMenu ? (
                <div className="text-xs text-zinc-500 py-6 text-center">Loading live menu...</div>
              ) : menuError ? (
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
                  {menuError}
                </div>
              ) : selected.items.length === 0 ? (
                <div className="text-xs text-zinc-500 py-6 text-center border border-dashed border-zinc-200 rounded-xl">
                  No active menu items published yet for this kitchen.
                </div>
              ) : (
                selected.items.map((item) => (
                  <div
                    key={item.id}
                    className="border border-zinc-200 rounded-xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-3 w-3 rounded-sm border flex items-center justify-center ${
                            item.isVeg ? "border-emerald-700" : "border-rose-700"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              item.isVeg ? "bg-emerald-700" : "bg-rose-700"
                            }`}
                          />
                        </span>
                        <span className="font-semibold text-sm text-zinc-900">{item.name}</span>
                        {item.badge && (
                          <span className="text-[10px] bg-zinc-200 text-zinc-800 px-1.5 py-0.5 rounded font-semibold">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5">{item.description}</p>
                      <div className="font-bold text-sm text-zinc-900 mt-1">₹{item.price}</div>
                    </div>
                    <button
                      onClick={() => addToCart(selected, item)}
                      className="px-3.5 py-1.5 rounded-lg bg-zinc-800 text-white text-xs font-semibold shrink-0 hover:bg-zinc-950"
                    >
                      + Add
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Bottom Cart Pill (Swiggy/Zomato feel!) */}
      {itemCount > 0 && !showCart && (
        <div className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-lg">
          <button
            onClick={() => setShowCart(true)}
            className="w-full bg-zinc-900 text-white rounded-2xl px-5 py-3.5 shadow-xl flex items-center justify-between hover:bg-zinc-800 transition"
          >
            <div className="text-left">
              <div className="text-xs font-bold">
                {itemCount} {itemCount === 1 ? "item" : "items"} • ₹{total}
              </div>
              <div className="text-[10px] text-zinc-300 truncate max-w-[200px]">
                {cart[0].listingName}
              </div>
            </div>
            <span className="text-xs font-extrabold">View Cart →</span>
          </button>
        </div>
      )}

      {/* Cart Drawer / Modal */}
      {showCart && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[88vh] overflow-y-auto p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-extrabold text-slate-900">
                {activeOrder
                  ? `Order #${activeOrder.id}`
                  : dataSource === "LIVE"
                    ? "Your Cart"
                    : "Checkout & Order"}
              </h2>
              <button
                onClick={() => setShowCart(false)}
                className="px-2.5 py-1 border border-slate-300 rounded-lg text-xs text-slate-700"
              >
                Close ✕
              </button>
            </div>

            {activeOrder ? (
              <div className="space-y-4">
                <div className="bg-slate-100 border border-slate-200 rounded-2xl p-3.5 text-xs space-y-1 text-slate-700">
                  <div className="font-bold text-slate-900">
                    {activeOrder.restaurant} • ₹{activeOrder.total}
                  </div>
                  <div>Delivering to: {activeOrder.address}</div>
                  <div>
                    Payment:{" "}
                    <strong>
                      {activeOrder.payMethod === "COD"
                        ? "Cash on Delivery (Preview)"
                        : "Razorpay Test Flow (No Real Charge)"}
                    </strong>
                  </div>
                  <div className="pt-1 text-slate-900 font-bold">
                    Handover OTP: <span className="font-mono bg-white border border-slate-300 px-2 py-0.5 rounded">{activeOrder.otp}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  {ORDER_STEPS.map((label, idx) => (
                    <div key={label} className="flex items-center gap-2.5 text-xs">
                      <span
                        className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          idx <= activeOrder.step
                            ? "bg-slate-900 text-white"
                            : "bg-slate-200 text-slate-500"
                        }`}
                      >
                        {idx <= activeOrder.step ? "✓" : idx + 1}
                      </span>
                      <span
                        className={
                          idx <= activeOrder.step
                            ? "font-bold text-slate-900"
                            : "text-slate-400"
                        }
                      >
                        {label}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  {activeOrder.step < ORDER_STEPS.length - 1 ? (
                    <button
                      onClick={() =>
                        setActiveOrder((prev) =>
                          prev ? { ...prev, step: prev.step + 1 } : null,
                        )
                      }
                      className="flex-1 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-950"
                    >
                      Advance Preview Status →
                    </button>
                  ) : (
                    <button
                      onClick={() => setActiveOrder(null)}
                      className="flex-1 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-950"
                    >
                      Start New Order
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-slate-500">
                  Interactive UI preview only — no real order or payment was sent. Connect Backend API (`4000`), PostgreSQL &amp; Razorpay Test Mode for live orders.
                </p>
              </div>
            ) : cart.length === 0 ? (
              <p className="text-sm text-slate-500">
                Your cart is empty. Add items from any cafe, restaurant, or mess.
              </p>
            ) : (
              <>
                <div className="text-xs text-slate-500">
                  From: <strong className="text-slate-900">{cart[0].listingName}</strong>
                </div>
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {cart.map((c) => (
                    <div
                      key={c.item.id}
                      className="flex justify-between items-center text-sm border-b border-slate-100 pb-2"
                    >
                      <div>
                        <div className="font-medium text-slate-900">{c.item.name}</div>
                        <div className="text-xs text-slate-500">
                          ₹{c.item.price} × {c.qty}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQty(c.item.id, -1)}
                          className="w-6 h-6 border border-slate-300 rounded font-bold"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold">{c.qty}</span>
                        <button
                          onClick={() => updateQty(c.item.id, 1)}
                          className="w-6 h-6 border border-slate-300 rounded font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Delivery Details */}
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your name"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-slate-50"
                  />
                  <input
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Delivery address (e.g. Scheme 54, Vijay Nagar)"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-slate-50"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setPayMethod("COD")}
                      className={`py-2 rounded-xl text-[11px] font-bold border ${
                        payMethod === "COD"
                          ? "bg-slate-800 text-white border-slate-800"
                          : "bg-slate-50 text-slate-700 border-slate-300"
                      }`}
                    >
                      Cash on Delivery
                    </button>
                    <button
                      onClick={() => setPayMethod("ONLINE_DEMO")}
                      className={`py-2 rounded-xl text-[11px] font-bold border ${
                        payMethod === "ONLINE_DEMO"
                          ? "bg-slate-800 text-white border-slate-800"
                          : "bg-slate-50 text-slate-700 border-slate-300"
                      }`}
                    >
                      UPI / Card (Preview)
                    </button>
                  </div>
                </div>

                {checkoutError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-2.5 text-[11px]">
                    {checkoutError}
                  </div>
                )}

                <div className="text-xs space-y-1 pt-2 border-t border-slate-200 text-slate-700">
                  <div className="flex justify-between">
                    <span>Item Subtotal</span>
                    <span>₹{subtotal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delivery Fee (illustrative)</span>
                    <span>₹{deliveryFee}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Platform Fee (illustrative)</span>
                    <span>₹{platformFee}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST 5% (illustrative Sec 9(5))</span>
                    <span>₹{tax}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-slate-900 pt-2 border-t border-slate-200">
                    <span>Total Payable</span>
                    <span>₹{total}</span>
                  </div>
                </div>

                <button
                  onClick={handlePlacePreviewOrder}
                  className="w-full py-3 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition"
                >
                  Place Preview Order • ₹{total}
                </button>
                <p className="text-[10px] text-slate-500 text-center">
                  Preview mode — no real money charged. Connect API (`4000`) + Razorpay Test Mode for live payments.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (like Zomato / Swiggy app) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-zinc-200 px-2 py-2 grid grid-cols-5 text-[10px] font-semibold text-zinc-500">
        <button
          onClick={() => {
            setCategory("ALL");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`flex flex-col items-center gap-0.5 ${category === "ALL" ? "text-zinc-950 font-bold" : ""}`}
        >
          <span className="text-base">🏠</span>
          Home
        </button>
        <button
          onClick={() => {
            window.scrollTo({ top: 0, behavior: "smooth" });
            setTimeout(() => searchRef.current?.focus(), 200);
          }}
          className="flex flex-col items-center gap-0.5"
        >
          <span className="text-base">🔍</span>
          Search
        </button>
        <button
          onClick={() => {
            setCategory("MESS_TIFFIN");
            tiffinRef.current?.scrollIntoView({ behavior: "smooth" });
          }}
          className={`flex flex-col items-center gap-0.5 ${category === "MESS_TIFFIN" ? "text-zinc-950 font-bold" : ""}`}
        >
          <span className="text-base">🍱</span>
          Tiffins
        </button>
        <button
          onClick={() => setShowCart(true)}
          className="flex flex-col items-center gap-0.5 relative"
        >
          <span className="text-base">🛒</span>
          Cart{itemCount > 0 ? ` (${itemCount})` : ""}
        </button>
        <Link href="/contact" className="flex flex-col items-center gap-0.5">
          <span className="text-base">🎧</span>
          Support
        </Link>
      </nav>
    </div>
  );
}

export function FoodHomeClient() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-5 py-12 text-sm text-zinc-500">
          Loading BiteRoute...
        </div>
      }
    >
      <FoodHomeInner />
    </Suspense>
  );
}
