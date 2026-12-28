import React, { useEffect, useMemo, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { API_URL, apiRequest, clearTokens, getAccessToken, setTokens, SOCKET_URL } from "./lib/api";
import { SplashScreen } from "./components/SplashScreen";

function cuisineVisual(cuisines: string[] = []): { emoji: string; bg: string } {
  const s = cuisines.join(" ").toLowerCase();
  if (s.includes("pizza")) return { emoji: "🍕", bg: "from-amber-200 via-orange-100 to-rose-100" };
  if (s.includes("biryani")) return { emoji: "🍚", bg: "from-orange-200 via-amber-100 to-yellow-100" };
  if (s.includes("burger")) return { emoji: "🍔", bg: "from-yellow-200 via-orange-100 to-amber-50" };
  if (s.includes("chinese")) return { emoji: "🍜", bg: "from-rose-200 via-orange-100 to-amber-50" };
  if (s.includes("south")) return { emoji: "🥞", bg: "from-emerald-100 via-amber-50 to-orange-100" };
  if (s.includes("dessert") || s.includes("cake")) return { emoji: "🍰", bg: "from-pink-100 via-rose-100 to-orange-50" };
  if (s.includes("beverage") || s.includes("coffee")) return { emoji: "🧋", bg: "from-amber-200 via-stone-100 to-orange-100" };
  return { emoji: "🍛", bg: "from-orange-200 via-amber-100 to-stone-100" };
}

export default function App() {
  const [token, setToken] = useState<string | null>(getAccessToken());
  const [user, setUser] = useState<any>(null);
  const [healthState, setHealthState] = useState<"CHECKING" | "OK" | "DB_OFF" | "API_OFF">("CHECKING");
  const catalogRef = useRef<HTMLElement>(null);
  const socketRef = useRef<Socket | null>(null);

  // Catalog
  const [area, setArea] = useState("ALL");
  const [query, setQuery] = useState("");
  const [selectedCuisine, setSelectedCuisine] = useState("");
  const [pureVeg, setPureVeg] = useState(false);
  const [fastOnly, setFastOnly] = useState(false);
  const [rating4Plus, setRating4Plus] = useState(false);
  const [under400, setUnder400] = useState(false);
  const [sortBy, setSortBy] = useState<"DEFAULT" | "RATING" | "ETA" | "COST">("DEFAULT");
  const [categories, setCategories] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [favIds, setFavIds] = useState<string[]>([]);
  const [loadingHome, setLoadingHome] = useState(true);
  const [pendingCoupon, setPendingCoupon] = useState("");

  // UI & Modals
  const [toast, setToast] = useState("");
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<"OTP" | "PASSWORD">("OTP");
  const [phone, setPhone] = useState("+919999000004");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sandboxOtp, setSandboxOtp] = useState("");
  const [email, setEmail] = useState("customer@dinefast.in");
  const [password, setPassword] = useState("Customer@123");
  const [authErr, setAuthErr] = useState("");

  const [selectedRest, setSelectedRest] = useState<any>(null);
  const [menuVegOnly, setMenuVegOnly] = useState(false);
  const [customItem, setCustomItem] = useState<any>(null);
  const [selVariant, setSelVariant] = useState("");
  const [selAddons, setSelAddons] = useState<string[]>([]);
  const [itemNote, setItemNote] = useState("");

  const [showCart, setShowCart] = useState(false);
  const [cart, setCart] = useState<any>(null);
  const [pricing, setPricing] = useState<any>(null);
  const [couponInput, setCouponInput] = useState("");
  const [addresses, setAddresses] = useState<any[]>([]);
  const [addrId, setAddrId] = useState("");
  const [showNewAddr, setShowNewAddr] = useState(false);
  const [newAddrLine, setNewAddrLine] = useState("");
  const [newAddrArea, setNewAddrArea] = useState("Vijay Nagar");
  const [cookNote, setCookNote] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [payMethod, setPayMethod] = useState<"COD" | "RAZORPAY">("COD");
  const [checkoutErr, setCheckoutErr] = useState("");

  const [showOrders, setShowOrders] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [ratingOrderId, setRatingOrderId] = useState<string | null>(null);
  const [restStars, setRestStars] = useState(5);
  const [riderStars, setRiderStars] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  const [showSupport, setShowSupport] = useState(false);
  const [tickets, setTickets] = useState<any[]>([]);
  const [tktSubject, setTktSubject] = useState("");
  const [tktMsg, setTktMsg] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3200);
  };

  const loadHome = async () => {
    setLoadingHome(true);
    try {
      const h = await fetch(`${API_URL}/health`);
      if (!h.ok) {
        setHealthState("DB_OFF");
        setLoadingHome(false);
        return;
      }
      setHealthState("OK");
      const data = await apiRequest(`/catalog/home?area=${encodeURIComponent(area)}`);
      setCategories(data.categories || []);
      setCoupons(data.coupons || []);
      setRestaurants(data.restaurants || []);
    } catch {
      setHealthState("API_OFF");
    } finally {
      setLoadingHome(false);
    }
  };

  const loadCustomerState = async () => {
    if (!getAccessToken()) return;
    try {
      const [me, cartData, addrList, ordList, favList, tktList] = await Promise.all([
        apiRequest("/auth/me"),
        apiRequest("/cart"),
        apiRequest("/addresses"),
        apiRequest("/orders"),
        apiRequest("/catalog/favourites"),
        apiRequest("/engagement/tickets"),
      ]);
      setUser(me);
      setCart(cartData.cart);
      setPricing(cartData.pricing);
      setAddresses(addrList || []);
      if (addrList?.length && !addrId) setAddrId(addrList[0].id);
      setOrders(ordList || []);
      setFavIds((favList || []).map((f: any) => f.restaurantId));
      setTickets(tktList || []);
    } catch {
      // Ignore expired token errors until re-login
    }
  };

  useEffect(() => {
    loadHome();
  }, [area]);

  useEffect(() => {
    if (!token) {
      setUser(null);
      setCart(null);
      setPricing(null);
      return;
    }
    loadCustomerState();
    const socket = io(SOCKET_URL, { auth: { token } });
    socketRef.current = socket;
    socket.on("order:status", () => {
      showToast("Order status updated live!");
      loadCustomerState();
    });
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token]);

  const filteredRestaurants = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = restaurants.filter((r) => {
      if (pureVeg && !r.isPureVeg) return false;
      if (fastOnly && (r.prepTimeMins || 30) > 30) return false;
      if (rating4Plus && Number(r.avgRating || 0) < 4) return false;
      if (under400 && (r.costForTwo || 400) > 400) return false;
      if (
        selectedCuisine &&
        !(r.cuisines || []).some((c: string) =>
          c.toLowerCase().includes(selectedCuisine.toLowerCase()),
        )
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        (r.cuisines || []).some((c: string) => c.toLowerCase().includes(q)) ||
        (r.area || "").toLowerCase().includes(q)
      );
    });
    if (sortBy === "RATING") return [...list].sort((a, b) => Number(b.avgRating) - Number(a.avgRating));
    if (sortBy === "ETA") return [...list].sort((a, b) => (a.prepTimeMins || 30) - (b.prepTimeMins || 30));
    if (sortBy === "COST") return [...list].sort((a, b) => (a.costForTwo || 300) - (b.costForTwo || 300));
    return list;
  }, [restaurants, pureVeg, fastOnly, rating4Plus, under400, selectedCuisine, query, sortBy]);

  const openRestaurant = async (id: string) => {
    try {
      const data = await apiRequest(`/catalog/restaurants/${id}`);
      setSelectedRest(data);
    } catch (e: any) {
      showToast(e.message);
    }
  };

  const toggleFavourite = async (restId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!token) {
      setShowAuth(true);
      return;
    }
    const res = await apiRequest(`/catalog/favourites/${restId}/toggle`, { method: "POST" });
    setFavIds((prev) => (res.favourite ? [...prev, restId] : prev.filter((id) => id !== restId)));
  };

  const startGroupOrder = async (restId: string) => {
    if (!token) {
      setShowAuth(true);
      return;
    }
    const group = await apiRequest("/orders/group", {
      method: "POST",
      body: JSON.stringify({ restaurantId: restId }),
    });
    showToast(`Group Order Code: ${group.inviteCode}`);
  };

  const addToCart = async (
    menuItemId: string,
    opts?: { variantId?: string; addonIds?: string[]; notes?: string; replaceExisting?: boolean },
  ) => {
    if (!token) {
      setShowAuth(true);
      return;
    }
    try {
      const data = await apiRequest("/cart/items", {
        method: "POST",
        body: JSON.stringify({
          menuItemId,
          quantity: 1,
          variantId: opts?.variantId || undefined,
          addonIds: opts?.addonIds?.length ? opts.addonIds : undefined,
          notes: opts?.notes || undefined,
          replaceExisting: Boolean(opts?.replaceExisting),
        }),
      });
      setCart(data.cart);
      setPricing(data.pricing);
      setCustomItem(null);
      if (pendingCoupon) {
        try {
          const applied = await apiRequest("/cart/coupon", {
            method: "POST",
            body: JSON.stringify({ code: pendingCoupon }),
          });
          setCart(applied.cart);
          setPricing(applied.pricing);
          setCouponInput(pendingCoupon);
          setPendingCoupon("");
          showToast(`Added + coupon ${pendingCoupon} applied!`);
          return;
        } catch {
          setPendingCoupon("");
        }
      }
      showToast("Item added to cart");
    } catch (err: any) {
      if (err.code === "DIFFERENT_RESTAURANT") {
        const ok = window.confirm("Your cart has items from another restaurant. Replace it?");
        if (ok) addToCart(menuItemId, { ...opts, replaceExisting: true });
        return;
      }
      showToast(err.message);
    }
  };

  const openCustomizeOrAdd = (item: any) => {
    const hasCustom = (item.variants?.length || 0) > 0 || (item.addons?.length || 0) > 0;
    if (!hasCustom) {
      addToCart(item.id);
      return;
    }
    setCustomItem(item);
    setSelVariant(item.variants?.[0]?.id || "");
    setSelAddons([]);
    setItemNote("");
  };

  const updateCartQty = async (cartItemId: string, quantity: number) => {
    const data = await apiRequest(`/cart/items/${cartItemId}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    });
    setCart(data.cart);
    setPricing(data.pricing);
  };

  const applyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) return;
    if (!token || !cart || (cart.items || []).length === 0) {
      setPendingCoupon(code);
      setCouponInput(code);
      showToast(`Code ${code} saved! Add items to apply at checkout.`);
      catalogRef.current?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    try {
      const data = await apiRequest("/cart/coupon", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      setCart(data.cart);
      setPricing(data.pricing);
      setCouponInput(code);
      showToast(`Coupon ${code} applied!`);
    } catch (err: any) {
      showToast(err.message);
    }
  };

  const saveNewAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await apiRequest("/addresses", {
        method: "POST",
        body: JSON.stringify({
          label: "Home",
          addressLine: newAddrLine,
          area: newAddrArea,
          city: "Indore",
          lat: 22.7533,
          lng: 75.8937,
          isDefault: true,
        }),
      });
      setAddresses((prev) => [created, ...prev]);
      setAddrId(created.id);
      setNewAddrLine("");
      setShowNewAddr(false);
      showToast("Address saved");
    } catch (err: any) {
      setCheckoutErr(err.message);
    }
  };

  const placeOrder = async () => {
    setCheckoutErr("");
    if (!addrId) {
      setCheckoutErr("Please select or add a delivery address.");
      return;
    }
    try {
      const order = await apiRequest("/orders", {
        method: "POST",
        headers: { "Idempotency-Key": `web-${Date.now()}` },
        body: JSON.stringify({
          addressId: addrId,
          paymentMethod: payMethod,
          cookingInstructions: cookNote || undefined,
          scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : undefined,
        }),
      });
      socketRef.current?.emit("order:join", order.id);
      if (payMethod === "RAZORPAY") {
        const payInit = await apiRequest("/payments/razorpay/create-order", {
          method: "POST",
          body: JSON.stringify({ orderId: order.id }),
        });
        showToast(payInit.mode === "SANDBOX" ? "Order created (Razorpay Sandbox mode)" : "Razorpay checkout ready");
      } else {
        showToast(`Order #${order.orderNumber} placed!`);
      }
      setCookNote("");
      setScheduledFor("");
      setShowCart(false);
      setShowOrders(true);
      await loadCustomerState();
    } catch (err: any) {
      setCheckoutErr(err.message);
    }
  };

  const handleSendOtp = async () => {
    setAuthErr("");
    try {
      const res = await fetch(`${API_URL}/auth/otp/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.message || "OTP send failed");
      setOtpSent(true);
      if (j.sandboxOtp) {
        setSandboxOtp(j.sandboxOtp);
        setOtp(j.sandboxOtp);
      }
    } catch (err: any) {
      setAuthErr(err.message);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr("");
    try {
      const data = await apiRequest("/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone, code: otp }),
      });
      setTokens(data.accessToken, data.refreshToken);
      setToken(data.accessToken);
      setShowAuth(false);
      showToast(`Welcome, ${data.user.name}`);
    } catch (err: any) {
      setAuthErr(err.message);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr("");
    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setTokens(data.accessToken, data.refreshToken);
      setToken(data.accessToken);
      setShowAuth(false);
      showToast(`Welcome, ${data.user.name}`);
    } catch (err: any) {
      setAuthErr(err.message);
    }
  };

  const cancelOrder = async (orderId: string) => {
    if (!window.confirm("Cancel this order?")) return;
    try {
      await apiRequest(`/orders/${orderId}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason: "Cancelled by customer" }),
      });
      showToast("Order cancelled");
      await loadCustomerState();
    } catch (err: any) {
      showToast(err.message);
    }
  };

  const reorder = async (orderId: string) => {
    await apiRequest(`/orders/${orderId}/reorder`, { method: "POST" });
    setShowOrders(false);
    setShowCart(true);
    await loadCustomerState();
  };

  const submitReview = async (orderId: string) => {
    try {
      await apiRequest("/engagement/reviews", {
        method: "POST",
        body: JSON.stringify({
          orderId,
          restaurantRating: restStars,
          deliveryRating: riderStars,
          comment: reviewComment,
        }),
      });
      setRatingOrderId(null);
      setReviewComment("");
      showToast("Review submitted!");
      await loadCustomerState();
      await loadHome();
    } catch (err: any) {
      showToast(err.message);
    }
  };

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/engagement/tickets", {
        method: "POST",
        body: JSON.stringify({ category: "Order Issue", subject: tktSubject, message: tktMsg }),
      });
      setTktSubject("");
      setTktMsg("");
      showToast("Support ticket submitted");
      await loadCustomerState();
    } catch (err: any) {
      showToast(err.message);
    }
  };

  const cartCount = (cart?.items || []).reduce((s: number, ci: any) => s + ci.quantity, 0);
  const topOffer = coupons[0];

  return (
    <div className="min-h-screen bg-white text-[#02060C] flex flex-col">
      <SplashScreen />
      {toast && (
        <div className="fixed bottom-6 right-6 z-[95] bg-[#02060C] text-white px-5 py-3 rounded-2xl text-xs font-bold shadow-2xl">
          {toast}
        </div>
      )}

      {/* ORANGE SWIGGY-STYLE HERO + HEADER */}
      <div className="bg-[#FF5200] text-white relative overflow-hidden">
        <header className="max-w-7xl mx-auto px-5 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => { setSelectedCuisine(""); setQuery(""); }}>
            <div className="h-10 w-10 rounded-xl bg-white flex items-center justify-center shadow-sm">
              <svg viewBox="0 0 64 64" className="h-6 w-6" fill="none">
                <path d="M16 14h15c11 0 19 8 19 18s-8 18-19 18H16V14z" fill="#FF5200" />
                <path d="M26 23v18M31 23v9c0 2.5-2.2 4.5-5 4.5s-5-2-5-4.5v-9M39 23v18" stroke="white" strokeWidth="3.5" strokeLinecap="round" />
              </svg>
            </div>
            <span className="text-xl font-extrabold tracking-tight">DINE FAST</span>
          </div>

          <nav className="flex items-center gap-3 md:gap-6 text-sm font-bold">
            <a href="http://localhost:5173" target="_blank" rel="noreferrer" className="hidden md:inline hover:opacity-85">
              Partner with us
            </a>
            <button onClick={() => (token ? setShowOrders(true) : setShowAuth(true))} className="hidden sm:inline hover:opacity-85">
              Orders{orders.length > 0 ? ` (${orders.length})` : ""}
            </button>
            <button onClick={() => (token ? setShowSupport(true) : setShowAuth(true))} className="hidden sm:inline hover:opacity-85">
              Help
            </button>
            <button
              onClick={() => (token ? setShowCart(true) : setShowAuth(true))}
              className="px-4 py-2.5 rounded-2xl border border-white/60 hover:bg-white/10 transition text-xs font-extrabold"
            >
              Cart{cartCount > 0 ? ` (${cartCount})` : ""}
            </button>
            {user ? (
              <button
                onClick={() => { clearTokens(); setToken(null); showToast("Signed out"); }}
                className="px-5 py-2.5 rounded-2xl bg-[#02060C] text-white text-xs font-extrabold hover:bg-slate-800 transition"
              >
                Logout
              </button>
            ) : (
              <button
                onClick={() => setShowAuth(true)}
                className="px-5 py-2.5 rounded-2xl bg-[#02060C] text-white text-xs font-extrabold hover:bg-slate-800 transition"
              >
                Sign in
              </button>
            )}
          </nav>
        </header>

        {/* Hero Center */}
        <div className="max-w-5xl mx-auto px-5 pt-8 pb-12 text-center space-y-6">
          <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight">
            Order food online. Discover best restaurants. DINE FAST it!
          </h1>

          {/* Side-by-side Location + Search */}
          <div className="max-w-3xl mx-auto grid sm:grid-cols-[240px_1fr] gap-3">
            <div className="bg-white text-[#02060C] rounded-2xl px-4 h-14 flex items-center gap-2 shadow-lg">
              <span className="text-[#FF5200] text-lg">📍</span>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full bg-transparent text-sm font-bold focus:outline-none cursor-pointer"
              >
                <option value="ALL">Indore (All Zones)</option>
                <option value="Vijay Nagar">Vijay Nagar, Indore</option>
                <option value="Palasia">Palasia, Indore</option>
                <option value="Bhawarkua">Bhawarkua, Indore</option>
              </select>
            </div>
            <div className="bg-white text-[#02060C] rounded-2xl px-4 h-14 flex items-center gap-2 shadow-lg">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && catalogRef.current?.scrollIntoView({ behavior: "smooth" })}
                placeholder="Search for restaurant, item or more"
                className="w-full bg-transparent text-sm font-medium focus:outline-none placeholder:text-slate-400"
              />
              <span className="text-slate-400 text-lg">🔍</span>
            </div>
          </div>

          {/* 3 Clean Quick-Action Cards (Swiggy-style white rounded tiles) */}
          <div className="grid sm:grid-cols-3 gap-4 pt-2 text-left text-[#02060C]">
            <button
              onClick={() => { setPureVeg(false); setSelectedCuisine(""); setSortBy("DEFAULT"); catalogRef.current?.scrollIntoView({ behavior: "smooth" }); }}
              className="bg-white rounded-3xl p-5 shadow-xl hover:-translate-y-0.5 transition flex flex-col justify-between h-36"
            >
              <div>
                <div className="text-lg font-extrabold tracking-tight">FOOD DELIVERY</div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">From Indore kitchens</div>
              </div>
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-orange-50 text-[#FF5200] text-[11px] font-extrabold">
                  {topOffer ? topOffer.title : "FAST DELIVERY"}
                </span>
                <span className="text-3xl">🍛</span>
              </div>
            </button>

            <button
              onClick={() => topOffer ? applyCoupon(topOffer.code) : catalogRef.current?.scrollIntoView({ behavior: "smooth" })}
              className="bg-white rounded-3xl p-5 shadow-xl hover:-translate-y-0.5 transition flex flex-col justify-between h-36"
            >
              <div>
                <div className="text-lg font-extrabold tracking-tight">BEST OFFERS</div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Tap to apply coupon</div>
              </div>
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-extrabold">
                  {topOffer ? topOffer.code : "FLAT DISCOUNTS"}
                </span>
                <span className="text-3xl">🏷️</span>
              </div>
            </button>

            <button
              onClick={() => { setSortBy("RATING"); setRating4Plus(false); catalogRef.current?.scrollIntoView({ behavior: "smooth" }); }}
              className="bg-white rounded-3xl p-5 shadow-xl hover:-translate-y-0.5 transition flex flex-col justify-between h-36"
            >
              <div>
                <div className="text-lg font-extrabold tracking-tight">TOP RATED</div>
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Customer favourites</div>
              </div>
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-orange-50 text-[#FF5200] text-[11px] font-extrabold">
                  VERIFIED REVIEWS
                </span>
                <span className="text-3xl">⭐</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* MAIN CLEAN WHITE CATALOG */}
      <main ref={catalogRef} className="max-w-7xl mx-auto w-full px-5 py-10 space-y-12 flex-1">
        {healthState !== "CHECKING" && healthState !== "OK" && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-xs font-semibold text-amber-900">
            {healthState === "DB_OFF"
              ? "PostgreSQL connected nahi hai. Apne CMD mein ek baar SETUP_DATABASE.bat chalao — turant saare Indore restaurants aur menu live aa jayenge."
              : "Backend API (port 5000) abhi offline hai. START_DINEFAST.bat chala kar API start karo."}
          </div>
        )}

        {/* Section 1: Food Categories */}
        {categories.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-extrabold tracking-tight">Order our best food options</h2>
              {selectedCuisine && (
                <button onClick={() => setSelectedCuisine("")} className="text-xs font-bold text-[#FF5200]">
                  Clear filter ✕
                </button>
              )}
            </div>
            <div className="flex gap-6 overflow-x-auto no-scrollbar pb-2">
              {categories.map((c) => {
                const active = selectedCuisine === c.name;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCuisine(active ? "" : c.name)}
                    className="flex flex-col items-center gap-2 shrink-0 w-24 group"
                  >
                    <div
                      className={`h-20 w-20 rounded-full flex items-center justify-center text-4xl transition ${
                        active
                          ? "bg-[#FF5200] shadow-lg scale-105"
                          : "bg-orange-50 group-hover:bg-orange-100"
                      }`}
                    >
                      {c.emoji}
                    </div>
                    <span className={`text-sm font-bold text-center ${active ? "text-[#FF5200]" : "text-slate-700"}`}>
                      {c.name}
                    </span>
                  </button>
                );
              })}
            </div>
            <hr className="border-slate-200" />
          </section>
        )}

        {/* Section 2: Top Restaurants Carousel */}
        {restaurants.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-2xl font-extrabold tracking-tight">
              Top restaurant chains in {area === "ALL" ? "Indore" : area}
            </h2>
            <div className="flex gap-6 overflow-x-auto no-scrollbar pb-2">
              {restaurants.slice(0, 6).map((r) => {
                const vis = cuisineVisual(r.cuisines);
                return (
                  <div
                    key={r.id}
                    onClick={() => openRestaurant(r.id)}
                    className="w-72 shrink-0 cursor-pointer group space-y-2.5"
                  >
                    <div className={`h-44 rounded-2xl bg-gradient-to-br ${vis.bg} relative overflow-hidden flex items-center justify-center shadow-sm`}>
                      <span className="text-6xl group-hover:scale-110 transition duration-300">{vis.emoji}</span>
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3.5 pb-2.5 flex items-end">
                        <span className="text-white font-extrabold text-sm tracking-tight uppercase">
                          {topOffer ? topOffer.title : `FROM ₹${r.minOrder || 99}`}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-0.5 px-1">
                      <h3 className="font-extrabold text-base truncate">{r.name}</h3>
                      <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                        <span className="h-5 w-5 rounded-full bg-emerald-600 text-white text-[10px] inline-flex items-center justify-center">★</span>
                        <span>{Number(r.avgRating || 0) > 0 ? Number(r.avgRating).toFixed(1) : "New"}</span>
                        <span className="text-slate-400">•</span>
                        <span>{r.prepTimeMins}-{r.prepTimeMins + 5} mins</span>
                      </div>
                      <p className="text-xs text-slate-500 truncate">{(r.cuisines || []).join(", ")}</p>
                      <p className="text-xs text-slate-500">{r.area}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <hr className="border-slate-200" />
          </section>
        )}

        {/* Section 3: Full Filterable Grid */}
        <section className="space-y-5">
          <h2 className="text-2xl font-extrabold tracking-tight">
            Restaurants with online food delivery in {area === "ALL" ? "Indore" : area}
          </h2>

          {/* Crisp Swiggy Filter Pills */}
          <div className="flex flex-wrap gap-2.5">
            <button onClick={() => setPureVeg((v) => !v)} className={`px-4 py-2 rounded-full text-xs font-bold border transition ${pureVeg ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-300 text-slate-700 hover:border-slate-500"}`}>
              Pure Veg
            </button>
            <button onClick={() => setFastOnly((v) => !v)} className={`px-4 py-2 rounded-full text-xs font-bold border transition ${fastOnly ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-300 text-slate-700 hover:border-slate-500"}`}>
              Fast Delivery
            </button>
            <button onClick={() => setRating4Plus((v) => !v)} className={`px-4 py-2 rounded-full text-xs font-bold border transition ${rating4Plus ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-300 text-slate-700 hover:border-slate-500"}`}>
              Ratings 4.0+
            </button>
            <button onClick={() => setUnder400((v) => !v)} className={`px-4 py-2 rounded-full text-xs font-bold border transition ${under400 ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-300 text-slate-700 hover:border-slate-500"}`}>
              Less than ₹400
            </button>
            <button onClick={() => setSortBy((s) => (s === "COST" ? "DEFAULT" : "COST"))} className={`px-4 py-2 rounded-full text-xs font-bold border transition ${sortBy === "COST" ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-300 text-slate-700 hover:border-slate-500"}`}>
              Cost: Low to High
            </button>
          </div>

          {loadingHome ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="space-y-2 animate-pulse">
                  <div className="h-44 rounded-2xl bg-slate-100" />
                  <div className="h-4 w-2/3 rounded bg-slate-100" />
                  <div className="h-3 w-1/2 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : filteredRestaurants.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500">
              No matching restaurants found. Try clearing your filters.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredRestaurants.map((r) => {
                const vis = cuisineVisual(r.cuisines);
                const isFav = favIds.includes(r.id);
                return (
                  <div key={r.id} onClick={() => openRestaurant(r.id)} className="cursor-pointer group space-y-2.5">
                    <div className={`h-44 rounded-2xl bg-gradient-to-br ${vis.bg} relative overflow-hidden flex items-center justify-center shadow-sm`}>
                      <span className="text-6xl group-hover:scale-110 transition duration-300">{vis.emoji}</span>
                      <button
                        onClick={(e) => toggleFavourite(r.id, e)}
                        className="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/90 flex items-center justify-center text-sm shadow"
                        title="Favourite"
                      >
                        {isFav ? "❤️" : "🤍"}
                      </button>
                      {r.isPureVeg && (
                        <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-extrabold">
                          PURE VEG
                        </span>
                      )}
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3.5 pb-2.5 flex items-end justify-between text-white">
                        <span className="font-extrabold text-xs uppercase tracking-tight">
                          {r.isOpen ? (topOffer ? topOffer.title : `₹${r.costForTwo} FOR TWO`) : "CLOSED"}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-0.5 px-1">
                      <h3 className="font-extrabold text-base truncate">{r.name}</h3>
                      <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                        <span className="h-5 w-5 rounded-full bg-emerald-600 text-white text-[10px] inline-flex items-center justify-center">★</span>
                        <span>{Number(r.avgRating || 0) > 0 ? Number(r.avgRating).toFixed(1) : "New"}</span>
                        <span className="text-slate-400">•</span>
                        <span>{r.prepTimeMins}-{r.prepTimeMins + 5} mins</span>
                      </div>
                      <p className="text-xs text-slate-500 truncate">{(r.cuisines || []).join(", ")}</p>
                      <p className="text-xs text-slate-500">{r.area} • ₹{r.costForTwo} for two</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="bg-[#F0F0F5] border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto px-5 py-10 grid sm:grid-cols-3 gap-8 text-sm text-slate-600">
          <div className="space-y-2">
            <div className="text-xl font-extrabold text-[#FF5200]">DINE FAST</div>
            <p className="text-xs">Food at Your Doorstep. Serving Indore, Madhya Pradesh.</p>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="font-extrabold text-[#02060C] text-sm mb-2">Service Areas</div>
            <div>Vijay Nagar, Indore</div>
            <div>Palasia, Indore</div>
            <div>Bhawarkua, Indore</div>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="font-extrabold text-[#02060C] text-sm mb-2">Portals</div>
            <div><a href="http://localhost:5173" target="_blank" rel="noreferrer" className="hover:text-[#FF5200]">Restaurant Partner Panel</a></div>
            <div><a href="http://localhost:5174" target="_blank" rel="noreferrer" className="hover:text-[#FF5200]">Super Admin Panel</a></div>
            <div><a href="http://localhost:5000/api-docs" target="_blank" rel="noreferrer" className="hover:text-[#FF5200]">API Documentation (Swagger)</a></div>
          </div>
        </div>
      </footer>

      {/* Menu Modal */}
      {selectedRest && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-5">
            <div className="flex justify-between items-start gap-3">
              <div>
                <h2 className="text-2xl font-extrabold">{selectedRest.name}</h2>
                <p className="text-xs text-slate-500">{selectedRest.area} • {selectedRest.prepTimeMins} mins • FSSAI {selectedRest.fssaiNumber || "Verified"}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => startGroupOrder(selectedRest.id)} className="px-3 py-1.5 rounded-xl bg-orange-50 text-[#FF5200] text-xs font-bold border border-orange-200">
                  Group Order
                </button>
                <button onClick={() => setSelectedRest(null)} className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold">✕</button>
              </div>
            </div>
            <button onClick={() => setMenuVegOnly((v) => !v)} className={`px-3.5 py-1.5 rounded-full text-xs font-bold border ${menuVegOnly ? "bg-emerald-600 text-white border-emerald-600" : "border-slate-300"}`}>
              ● Veg Only
            </button>
            {(selectedRest.menuCategories || []).map((cat: any) => (
              <div key={cat.id} className="space-y-3">
                <h3 className="font-extrabold text-base border-b pb-1">{cat.name}</h3>
                {(cat.items || []).filter((i: any) => !menuVegOnly || i.isVeg).map((item: any) => {
                  const hasOpts = (item.variants?.length || 0) > 0 || (item.addons?.length || 0) > 0;
                  return (
                    <div key={item.id} className="flex justify-between items-center gap-4 pb-3 border-b border-slate-100">
                      <div className="space-y-0.5">
                        <div className="text-[10px] font-bold">{item.isVeg ? "🟢 VEG" : "🔴 NON-VEG"} {item.isBestseller ? "• ★ Bestseller" : ""}</div>
                        <div className="font-extrabold text-sm">{item.name}</div>
                        <div className="font-bold text-sm">₹{item.discountPrice || item.price}</div>
                        <p className="text-xs text-slate-500">{item.description}</p>
                      </div>
                      <button
                        disabled={!item.isAvailable}
                        onClick={() => openCustomizeOrAdd(item)}
                        className="px-6 py-2 rounded-xl border border-slate-200 shadow-sm text-emerald-700 font-extrabold text-xs hover:bg-emerald-50 disabled:opacity-40 shrink-0"
                      >
                        {item.isAvailable ? (hasOpts ? "ADD +" : "ADD") : "OUT"}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
            {(selectedRest.reviews || []).length > 0 && (
              <div className="space-y-2 pt-2">
                <h3 className="font-extrabold text-sm">Reviews ({selectedRest.reviews.length})</h3>
                {selectedRest.reviews.map((rv: any) => (
                  <div key={rv.id} className="bg-slate-50 rounded-xl p-3 text-xs">
                    <div className="font-bold">{rv.user?.name} • ★ {rv.restaurantRating}/5</div>
                    <p className="text-slate-600">{rv.comment}</p>
                    {rv.partnerReply && <p className="text-[#FF5200] mt-1"><strong>Partner:</strong> {rv.partnerReply}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Customization Modal */}
      {customItem && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between">
              <h3 className="font-extrabold text-lg">{customItem.name}</h3>
              <button onClick={() => setCustomItem(null)} className="text-xs font-bold">✕</button>
            </div>
            {(customItem.variants || []).length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-bold">Choose Variant</div>
                {customItem.variants.map((v: any) => (
                  <label key={v.id} className="flex justify-between text-xs border rounded-xl px-3 py-2.5 cursor-pointer">
                    <span><input type="radio" checked={selVariant === v.id} onChange={() => setSelVariant(v.id)} className="mr-2" />{v.name}</span>
                    <span>+₹{v.priceDelta}</span>
                  </label>
                ))}
              </div>
            )}
            {(customItem.addons || []).length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-bold">Add-ons</div>
                {customItem.addons.map((a: any) => (
                  <label key={a.id} className="flex justify-between text-xs border rounded-xl px-3 py-2.5 cursor-pointer">
                    <span>
                      <input type="checkbox" checked={selAddons.includes(a.id)} onChange={(e) => setSelAddons((p) => (e.target.checked ? [...p, a.id] : p.filter((x) => x !== a.id)))} className="mr-2" />
                      {a.name}
                    </span>
                    <span>+₹{a.price}</span>
                  </label>
                ))}
              </div>
            )}
            <input value={itemNote} onChange={(e) => setItemNote(e.target.value)} placeholder="Cooking note (optional)" className="w-full border rounded-xl px-3 py-2 text-xs" />
            <button onClick={() => addToCart(customItem.id, { variantId: selVariant, addonIds: selAddons, notes: itemNote })} className="w-full py-3 rounded-xl bg-[#FF5200] text-white font-bold text-sm">
              Add Item to Cart
            </button>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {showAuth && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-extrabold">Sign in to DINE FAST</h2>
              <button onClick={() => setShowAuth(false)} className="text-xs font-bold">✕</button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button onClick={() => setAuthMode("OTP")} className={`py-2 rounded-xl border ${authMode === "OTP" ? "bg-[#FF5200] text-white border-[#FF5200]" : ""}`}>Mobile OTP</button>
              <button onClick={() => setAuthMode("PASSWORD")} className={`py-2 rounded-xl border ${authMode === "PASSWORD" ? "bg-[#FF5200] text-white border-[#FF5200]" : ""}`}>Email Login</button>
            </div>
            {authErr && <div className="bg-rose-50 text-rose-700 text-xs rounded-xl p-2.5">{authErr}</div>}
            {authMode === "OTP" ? (
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+919999000004" className="w-full border rounded-xl px-3 py-2.5 text-sm" />
                {!otpSent ? (
                  <button type="button" onClick={handleSendOtp} className="w-full py-2.5 rounded-xl bg-[#FF5200] text-white font-bold text-sm">Send OTP</button>
                ) : (
                  <>
                    {sandboxOtp && <div className="text-xs font-bold text-orange-700 bg-orange-50 rounded-xl p-2">Dev Sandbox OTP: {sandboxOtp}</div>}
                    <input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="4-digit OTP" className="w-full border rounded-xl px-3 py-2.5 text-sm" />
                    <button className="w-full py-2.5 rounded-xl bg-[#FF5200] text-white font-bold text-sm">Verify &amp; Continue</button>
                  </>
                )}
              </form>
            ) : (
              <form onSubmit={handlePasswordLogin} className="space-y-3">
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required className="w-full border rounded-xl px-3 py-2.5 text-sm" />
                <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required className="w-full border rounded-xl px-3 py-2.5 text-sm" />
                <button className="w-full py-2.5 rounded-xl bg-[#FF5200] text-white font-bold text-sm">Sign In</button>
                <p className="text-[11px] text-center text-slate-400">Seeded: customer@dinefast.in / Customer@123</p>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      {showCart && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-extrabold">Your Cart</h2>
              <button onClick={() => setShowCart(false)} className="text-xs font-bold border px-2.5 py-1 rounded-lg">✕</button>
            </div>
            {!cart || (cart.items || []).length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">Your cart is empty.</p>
            ) : (
              <>
                <div className="text-xs text-slate-500">From <strong className="text-[#02060C]">{cart.restaurant?.name}</strong></div>
                <div className="space-y-2">
                  {cart.items.map((ci: any) => (
                    <div key={ci.id} className="flex justify-between items-center text-xs border-b pb-2">
                      <div>
                        <div className="font-bold">{ci.menuItem?.name}</div>
                        {ci.variantName && <div className="text-slate-500">{ci.variantName}</div>}
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateCartQty(ci.id, ci.quantity - 1)} className="h-6 w-6 border rounded font-bold">-</button>
                        <span className="font-bold">{ci.quantity}</span>
                        <button onClick={() => updateCartQty(ci.id, ci.quantity + 1)} className="h-6 w-6 border rounded font-bold">+</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="Coupon (DINE50 / FREEDEL)" className="flex-1 border rounded-xl px-3 py-2 text-xs uppercase font-bold" />
                  <button onClick={() => applyCoupon()} className="px-4 py-2 rounded-xl bg-[#02060C] text-white text-xs font-bold">Apply</button>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs"><span className="font-bold">Delivery Address</span><button onClick={() => setShowNewAddr((v) => !v)} className="text-[#FF5200] font-bold">+ Add New</button></div>
                  {showNewAddr ? (
                    <form onSubmit={saveNewAddress} className="space-y-2 bg-slate-50 p-3 rounded-xl">
                      <input value={newAddrLine} onChange={(e) => setNewAddrLine(e.target.value)} required placeholder="Flat / Street" className="w-full border rounded-lg px-3 py-1.5 text-xs bg-white" />
                      <select value={newAddrArea} onChange={(e) => setNewAddrArea(e.target.value)} className="w-full border rounded-lg px-3 py-1.5 text-xs bg-white">
                        <option>Vijay Nagar</option><option>Palasia</option><option>Bhawarkua</option>
                      </select>
                      <button className="px-3 py-1.5 rounded-lg bg-[#FF5200] text-white text-xs font-bold">Save</button>
                    </form>
                  ) : (
                    <select value={addrId} onChange={(e) => setAddrId(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-xs">
                      <option value="">Select address...</option>
                      {addresses.map((a) => <option key={a.id} value={a.id}>{a.label}: {a.addressLine} ({a.area})</option>)}
                    </select>
                  )}
                </div>
                <input value={cookNote} onChange={(e) => setCookNote(e.target.value)} placeholder="Cooking instructions (optional)" className="w-full border rounded-xl px-3 py-2 text-xs" />
                <label className="block text-[11px] font-bold text-slate-600">
                  Schedule Delivery (optional)
                  <input type="datetime-local" value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2 text-xs" />
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                  <button onClick={() => setPayMethod("COD")} className={`py-2 rounded-xl border ${payMethod === "COD" ? "bg-[#02060C] text-white" : ""}`}>Cash on Delivery</button>
                  <button onClick={() => setPayMethod("RAZORPAY")} className={`py-2 rounded-xl border ${payMethod === "RAZORPAY" ? "bg-[#02060C] text-white" : ""}`}>Razorpay (UPI/Card)</button>
                </div>
                {pricing && (
                  <div className="text-xs space-y-1 border-t pt-3">
                    <div className="flex justify-between"><span>Item Total</span><span>₹{pricing.itemSubtotal}</span></div>
                    {pricing.couponDiscount > 0 && <div className="flex justify-between text-emerald-700 font-bold"><span>Coupon Discount</span><span>-₹{pricing.couponDiscount}</span></div>}
                    <div className="flex justify-between"><span>Delivery Fee</span><span>₹{pricing.deliveryFee}</span></div>
                    <div className="flex justify-between"><span>Platform Fee</span><span>₹{pricing.platformFee}</span></div>
                    <div className="flex justify-between"><span>GST</span><span>₹{pricing.taxAmount}</span></div>
                    <div className="flex justify-between font-extrabold text-sm pt-2 border-t"><span>TO PAY</span><span>₹{pricing.totalAmount}</span></div>
                  </div>
                )}
                {checkoutErr && <div className="bg-rose-50 text-rose-700 text-xs rounded-xl p-2.5">{checkoutErr}</div>}
                <button onClick={placeOrder} className="w-full py-3 rounded-xl bg-[#FF5200] text-white font-extrabold text-sm">
                  Place Order • ₹{pricing?.totalAmount ?? 0}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Orders Drawer */}
      {showOrders && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-extrabold">Orders &amp; Live Tracking</h2>
              <button onClick={() => setShowOrders(false)} className="text-xs font-bold border px-2.5 py-1 rounded-lg">✕</button>
            </div>
            {user && (
              <div className="bg-orange-50 rounded-2xl p-3 text-xs flex justify-between font-bold">
                <span>Referral Code: {user.referralCode}</span>
                <span>Points: {user.rewardPoints}</span>
              </div>
            )}
            {orders.length === 0 ? <p className="text-xs text-slate-500 text-center py-8">No orders yet.</p> : orders.map((o) => (
              <div key={o.id} className="border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-extrabold text-sm">{o.restaurant?.name} <span className="text-slate-400">#{o.orderNumber}</span></span>
                  <span className="px-2 py-0.5 rounded bg-orange-100 text-[#FF5200] font-bold">{o.status}</span>
                </div>
                <div className="text-slate-600">{(o.items || []).map((i: any) => `${i.quantity}× ${i.nameSnapshot}`).join(", ")}</div>
                <div className="flex justify-between items-center">
                  <span>₹{o.totalAmount} • OTP: <strong className="font-mono">{o.deliveryOtp}</strong></span>
                  <div className="flex gap-1.5">
                    <button onClick={() => reorder(o.id)} className="px-2.5 py-1 rounded-lg bg-[#02060C] text-white font-bold">Reorder</button>
                    {o.status === "PLACED" && <button onClick={() => cancelOrder(o.id)} className="px-2.5 py-1 rounded-lg border border-rose-300 text-rose-700 font-bold">Cancel</button>}
                    {o.status === "DELIVERED" && !o.review && <button onClick={() => setRatingOrderId(o.id)} className="px-2.5 py-1 rounded-lg bg-[#FF5200] text-white font-bold">Rate ★</button>}
                  </div>
                </div>
                {ratingOrderId === o.id && (
                  <div className="bg-orange-50 rounded-xl p-3 space-y-2">
                    <div className="flex gap-3">
                      <label>Food <select value={restStars} onChange={(e) => setRestStars(Number(e.target.value))} className="border rounded px-1">{[5,4,3,2,1].map(n => <option key={n} value={n}>{n}★</option>)}</select></label>
                      <label>Rider <select value={riderStars} onChange={(e) => setRiderStars(Number(e.target.value))} className="border rounded px-1">{[5,4,3,2,1].map(n => <option key={n} value={n}>{n}★</option>)}</select></label>
                    </div>
                    <input value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder="Feedback..." className="w-full border rounded-lg px-2 py-1.5 bg-white" />
                    <button onClick={() => submitReview(o.id)} className="px-3 py-1 rounded-lg bg-[#FF5200] text-white font-bold">Submit</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Support Drawer */}
      {showSupport && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex justify-between">
              <h2 className="text-lg font-extrabold">Help &amp; Support</h2>
              <button onClick={() => setShowSupport(false)} className="text-xs font-bold">✕</button>
            </div>
            <form onSubmit={submitTicket} className="space-y-2 text-xs">
              <input value={tktSubject} onChange={(e) => setTktSubject(e.target.value)} required placeholder="Subject" className="w-full border rounded-xl px-3 py-2" />
              <textarea value={tktMsg} onChange={(e) => setTktMsg(e.target.value)} required rows={3} placeholder="Describe your issue..." className="w-full border rounded-xl px-3 py-2" />
              <button className="w-full py-2.5 rounded-xl bg-[#FF5200] text-white font-bold">Submit Ticket</button>
            </form>
            <div className="space-y-2 text-xs">
              {tickets.map((t) => (
                <div key={t.id} className="border rounded-xl p-3">
                  <div className="flex justify-between font-bold"><span>#{t.ticketNo} • {t.subject}</span><span>{t.status}</span></div>
                  <div className="text-slate-600 mt-1">{t.messages?.[t.messages.length - 1]?.body}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
