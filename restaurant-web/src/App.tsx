import React, { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { apiRequest, clearTokens, getAccessToken, setTokens, SOCKET_URL } from "./lib/api";
import { SplashScreen } from "./components/SplashScreen";

type Tab = "ORDERS" | "MENU" | "ANALYTICS" | "COUPONS" | "REVIEWS" | "PROFILE";

export default function App() {
  const [token, setToken] = useState<string | null>(getAccessToken());
  const [email, setEmail] = useState("partner@dinefast.in");
  const [password, setPassword] = useState("Partner@123");
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);
  const [healthState, setHealthState] = useState<"CHECKING" | "OK" | "DB_OFF" | "API_OFF">("CHECKING");

  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";
    fetch(`${apiBase}/health`)
      .then(async (r) => {
        if (r.ok) {
          setHealthState("OK");
        } else {
          setHealthState("DB_OFF");
        }
      })
      .catch(() => setHealthState("API_OFF"));
  }, []);

  const [tab, setTab] = useState<Tab>("ORDERS");
  const [restaurant, setRestaurant] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [toast, setToast] = useState("");

  // Forms
  const [newCatName, setNewCatName] = useState("");
  const [itemCatId, setItemCatId] = useState("");
  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [itemVeg, setItemVeg] = useState(true);
  const [prepChoice, setPrepChoice] = useState<Record<string, number>>({});
  const [couponCode, setCouponCode] = useState("");
  const [couponTitle, setCouponTitle] = useState("");
  const [couponVal, setCouponVal] = useState("50");
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const loadAll = async () => {
    try {
      setErrorMsg("");
      const rest = await apiRequest("/partner/restaurant");
      setRestaurant(rest);
      if (rest?.menuCategories?.[0]?.id && !itemCatId) setItemCatId(rest.menuCategories[0].id);
      if (rest) {
        const [ord, ana] = await Promise.all([
          apiRequest("/partner/orders"),
          apiRequest("/partner/analytics"),
        ]);
        setOrders(ord);
        setAnalytics(ana);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load partner data");
    }
  };

  useEffect(() => {
    if (!token) return;
    loadAll();
    const socket = io(SOCKET_URL, { auth: { token } });
    socket.on("order:new", () => {
      showToast("🔔 New order received!");
      loadAll();
    });
    socket.on("order:status", () => loadAll());
    return () => {
      socket.disconnect();
    };
  }, [token]);

  useEffect(() => {
    if (!token || !restaurant?.id) return;
    const socket = io(SOCKET_URL, { auth: { token } });
    socket.emit("restaurant:join", restaurant.id);
    socket.on("order:new", () => {
      showToast("🔔 New order arrived!");
      loadAll();
    });
    return () => {
      socket.disconnect();
    };
  }, [token, restaurant?.id]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setLoading(true);
    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (!["RESTAURANT_OWNER", "ADMIN"].includes(data.user.role)) {
        throw new Error("Please sign in with a Restaurant Partner account.");
      }
      setTokens(data.accessToken, data.refreshToken);
      setToken(data.accessToken);
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    clearTokens();
    setToken(null);
    setRestaurant(null);
  };

  const updateOrderStatus = async (orderId: string, status: string, prepTimeMins?: number, reason?: string) => {
    try {
      await apiRequest(`/partner/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, prepTimeMins, reason }),
      });
      showToast(`Order marked ${status.replace(/_/g, " ")}`);
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const toggleOpen = async () => {
    if (!restaurant) return;
    try {
      const updated = await apiRequest("/partner/restaurant", {
        method: "PATCH",
        body: JSON.stringify({ isOpen: !restaurant.isOpen }),
      });
      setRestaurant({ ...restaurant, isOpen: updated.isOpen });
      showToast(updated.isOpen ? "Restaurant is now OPEN" : "Restaurant PAUSED");
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await apiRequest("/partner/categories", { method: "POST", body: JSON.stringify({ name: newCatName.trim() }) });
      setNewCatName("");
      await loadAll();
      showToast("Menu category added");
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/partner/items", {
        method: "POST",
        body: JSON.stringify({
          categoryId: itemCatId,
          name: itemName.trim(),
          description: itemDesc.trim(),
          price: Number(itemPrice),
          isVeg: itemVeg,
        }),
      });
      setItemName("");
      setItemPrice("");
      setItemDesc("");
      await loadAll();
      showToast("Menu item added");
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const toggleStock = async (item: any) => {
    try {
      await apiRequest(`/partner/items/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isAvailable: !item.isAvailable }),
      });
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const deleteItem = async (id: string) => {
    if (!confirm("Delete this menu item?")) return;
    try {
      await apiRequest(`/partner/items/${id}`, { method: "DELETE" });
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/partner/coupons", {
        method: "POST",
        body: JSON.stringify({
          code: couponCode.toUpperCase(),
          title: couponTitle,
          type: "FLAT",
          value: Number(couponVal),
          minOrder: 199,
        }),
      });
      setCouponCode("");
      setCouponTitle("");
      await loadAll();
      showToast("Coupon created");
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const replyReview = async (reviewId: string) => {
    const reply = (replyDraft[reviewId] || "").trim();
    if (!reply) return;
    try {
      await apiRequest(`/partner/reviews/${reviewId}/reply`, {
        method: "POST",
        body: JSON.stringify({ reply }),
      });
      setReplyDraft((d) => ({ ...d, [reviewId]: "" }));
      await loadAll();
      showToast("Reply posted");
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-orange-50 via-white to-slate-100">
        <SplashScreen subtitle="Restaurant Partner Panel" />
        <form onSubmit={handleLogin} className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-8 shadow-xl space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#FACC15] text-[#0F172A] font-black text-xl flex items-center justify-center">D</div>
            <div>
              <h1 className="text-xl font-black text-slate-900">DINE FAST</h1>
              <p className="text-xs text-slate-500">Restaurant Partner Panel • Food at Your Doorstep.</p>
            </div>
          </div>
          {healthState !== "CHECKING" && healthState !== "OK" && (
            <div className="bg-amber-50 border border-amber-300 text-amber-900 text-xs rounded-xl p-3 font-medium">
              {healthState === "DB_OFF"
                ? "Backend running, lekin PostgreSQL connected nahi hai. Docker chalu karo ya Neon/Supabase DATABASE_URL backend/.env mein daalo."
                : "Backend API (port 5000) abhi offline hai. START_DINEFAST.bat se API window check karo."}
            </div>
          )}
          {authError && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl p-3">{authError}</div>}
          <div className="space-y-3">
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required placeholder="Partner Email" className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm" />
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required placeholder="Password" className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm" />
          </div>
          <button disabled={loading} className="w-full py-3 rounded-xl bg-[#FC8019] hover:bg-orange-600 text-white font-bold text-sm transition disabled:opacity-50">
            {loading ? "Signing in..." : "Sign in to Kitchen Desk"}
          </button>
          <p className="text-[11px] text-center text-slate-400">Seeded demo login: partner@dinefast.in / Partner@123</p>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <SplashScreen subtitle="Restaurant Partner Panel" />
      {toast && <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-lg">{toast}</div>}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#FACC15] text-[#0F172A] font-black flex items-center justify-center">D</div>
            <div>
              <div className="font-black text-sm text-slate-900">{restaurant?.name || "Restaurant Partner"}</div>
              <div className="text-[11px] text-slate-500">{restaurant?.area || "Indore"} • Status: {restaurant?.approvalStatus || "LOADING"}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {restaurant && (
              <button onClick={toggleOpen} className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${restaurant.isOpen ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"}`}>
                {restaurant.isOpen ? "● OPEN LIVE" : "○ PAUSED"}
              </button>
            )}
            <button onClick={logout} className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100">Logout</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-5 space-y-5">
        {errorMsg && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 text-xs font-semibold">{errorMsg}</div>}

        <div className="flex flex-wrap gap-2">
          {(["ORDERS", "MENU", "ANALYTICS", "COUPONS", "REVIEWS", "PROFILE"] as Tab[]).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-xl text-xs font-bold transition ${tab === t ? "bg-[#FACC15] text-[#0F172A]" : "bg-white border border-slate-200 text-slate-700 hover:border-orange-400"}`}>
              {t === "ORDERS" ? `Orders (${orders.filter((o) => o.status === "PLACED").length} New)` : t}
            </button>
          ))}
        </div>

        {tab === "ORDERS" && (
          <div className="space-y-3">
            {orders.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-sm text-slate-500">No orders yet.</div>
            ) : (
              orders.map((o) => (
                <div key={o.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-black text-sm">#{o.orderNumber}</span>
                      <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-800 text-[10px] font-bold">{o.status}</span>
                      <span className="text-xs text-slate-500">{o.user?.name} • {o.paymentMethod}</span>
                    </div>
                    <div className="text-xs font-medium text-slate-700">
                      {(o.items || []).map((i: any) => `${i.quantity}× ${i.nameSnapshot}`).join(", ")}
                    </div>
                    <div className="text-xs text-slate-500">
                      Subtotal ₹{o.itemSubtotal} • Your Payout: <strong>₹{o.restaurantPayable}</strong>
                      {(o.status === "READY_FOR_PICKUP" || o.status === "RIDER_ASSIGNED") && (
                        <span className="ml-2 px-2 py-0.5 rounded bg-slate-900 text-white font-mono">Pickup OTP: {o.pickupOtp}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {o.status === "PLACED" && (
                      <>
                        <select value={prepChoice[o.id] ?? 20} onChange={(e) => setPrepChoice((p) => ({ ...p, [o.id]: Number(e.target.value) }))} className="border rounded-xl px-2.5 py-2 text-xs">
                          <option value={15}>15m</option>
                          <option value={20}>20m</option>
                          <option value={30}>30m</option>
                          <option value={45}>45m</option>
                        </select>
                        <button onClick={() => updateOrderStatus(o.id, "REJECTED", undefined, "Kitchen busy")} className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold">Reject</button>
                        <button onClick={() => updateOrderStatus(o.id, "ACCEPTED", prepChoice[o.id] ?? 20)} className="px-4 py-2 rounded-xl bg-[#FACC15] text-[#0F172A] text-xs font-bold">Accept</button>
                      </>
                    )}
                    {o.status === "ACCEPTED" && (
                      <button onClick={() => updateOrderStatus(o.id, "PREPARING")} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">Start Preparing</button>
                    )}
                    {o.status === "PREPARING" && (
                      <button onClick={() => updateOrderStatus(o.id, "READY_FOR_PICKUP")} className="px-4 py-2 rounded-xl bg-[#FACC15] text-[#0F172A] text-xs font-bold">Ready for Pickup</button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "MENU" && restaurant && (
          <div className="space-y-5">
            <div className="grid md:grid-cols-2 gap-4">
              <form onSubmit={addCategory} className="bg-white border border-slate-200 rounded-2xl p-4 flex gap-2">
                <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="New menu category (e.g. Starters)" className="flex-1 border rounded-xl px-3 py-2 text-xs" />
                <button className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">Add Category</button>
              </form>
              <form onSubmit={addItem} className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-2 gap-2 text-xs">
                <select value={itemCatId} onChange={(e) => setItemCatId(e.target.value)} required className="border rounded-xl px-3 py-2">
                  {(restaurant.menuCategories || []).map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input value={itemName} onChange={(e) => setItemName(e.target.value)} required placeholder="Dish name" className="border rounded-xl px-3 py-2" />
                <input value={itemPrice} onChange={(e) => setItemPrice(e.target.value)} required type="number" placeholder="Price ₹" className="border rounded-xl px-3 py-2" />
                <input value={itemDesc} onChange={(e) => setItemDesc(e.target.value)} placeholder="Description" className="border rounded-xl px-3 py-2" />
                <button type="button" onClick={() => setItemVeg((v) => !v)} className={`py-2 rounded-xl border font-bold ${itemVeg ? "bg-emerald-50 border-emerald-600 text-emerald-800" : "bg-rose-50 border-rose-600 text-rose-800"}`}>{itemVeg ? "● VEG" : "▲ NON-VEG"}</button>
                <button className="py-2 rounded-xl bg-[#FACC15] text-[#0F172A] font-bold">Add Dish</button>
              </form>
            </div>
            {(restaurant.menuCategories || []).map((c: any) => (
              <div key={c.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
                <h3 className="font-bold text-sm text-slate-900">{c.name}</h3>
                {(c.items || []).map((item: any) => (
                  <div key={item.id} className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                    <div>
                      <span className="font-bold">{item.name}</span> — ₹{item.price}
                      <span className="ml-2 text-slate-400">{item.isVeg ? "VEG" : "NON-VEG"}</span>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => toggleStock(item)} className={`px-2.5 py-1 rounded-lg font-bold ${item.isAvailable ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>{item.isAvailable ? "In Stock" : "Out of Stock"}</button>
                      <button onClick={() => deleteItem(item.id)} className="px-2 py-1 text-rose-600 font-bold">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {tab === "ANALYTICS" && analytics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Orders", value: analytics.totalOrders },
              { label: "Gross Sales", value: `₹${Math.round(analytics.grossSales)}` },
              { label: `Commission (${analytics.commissionRate}%)`, value: `₹${Math.round(analytics.totalCommission)}` },
              { label: "Net Payout", value: `₹${Math.round(analytics.netPayout)}`, orange: true },
            ].map((k) => (
              <div key={k.label} className={`rounded-2xl p-5 border ${k.orange ? "bg-orange-50 border-orange-300" : "bg-white border-slate-200"}`}>
                <div className="text-xs text-slate-500">{k.label}</div>
                <div className={`text-2xl font-black mt-1 ${k.orange ? "text-[#CA8A04]" : "text-slate-900"}`}>{k.value}</div>
              </div>
            ))}
          </div>
        )}

        {tab === "COUPONS" && (
          <div className="space-y-4">
            <form onSubmit={createCoupon} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap gap-2 text-xs">
              <input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} required placeholder="CODE (e.g. SPICE40)" className="border rounded-xl px-3 py-2 font-bold uppercase" />
              <input value={couponTitle} onChange={(e) => setCouponTitle(e.target.value)} required placeholder="Title" className="border rounded-xl px-3 py-2" />
              <input value={couponVal} onChange={(e) => setCouponVal(e.target.value)} required type="number" placeholder="Flat ₹ off" className="border rounded-xl px-3 py-2 w-28" />
              <button className="px-4 py-2 rounded-xl bg-[#FACC15] text-[#0F172A] font-bold">Create Coupon</button>
            </form>
            <div className="grid sm:grid-cols-3 gap-3">
              {(restaurant?.coupons || []).map((c: any) => (
                <div key={c.id} className="bg-white border border-slate-200 rounded-2xl p-4 text-xs">
                  <div className="font-black text-sm text-[#CA8A04]">{c.code}</div>
                  <div className="font-bold">{c.title}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "REVIEWS" && (
          <div className="space-y-3">
            {(restaurant?.reviews || []).length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center text-xs text-slate-500">No customer reviews yet.</div>
            ) : (
              (restaurant?.reviews || []).map((r: any) => (
                <div key={r.id} className="bg-white border border-slate-200 rounded-2xl p-4 text-xs space-y-2">
                  <div className="flex justify-between"><span className="font-bold">{r.user?.name}</span><span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold">★ {r.restaurantRating}/5</span></div>
                  <p className="text-slate-600">{r.comment}</p>
                  {r.partnerReply ? <div className="border-l-2 border-[#FC8019] pl-2"><strong>Reply:</strong> {r.partnerReply}</div> : (
                    <div className="flex gap-2">
                      <input value={replyDraft[r.id] || ""} onChange={(e) => setReplyDraft((d) => ({ ...d, [r.id]: e.target.value }))} placeholder="Reply to customer..." className="flex-1 border rounded-xl px-3 py-1.5" />
                      <button onClick={() => replyReview(r.id)} className="px-3 py-1.5 rounded-xl bg-[#FACC15] text-[#0F172A] font-bold">Reply</button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === "PROFILE" && restaurant && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2 text-sm">
            <h2 className="font-black text-base">{restaurant.name}</h2>
            <p className="text-xs text-slate-600">{restaurant.address}, {restaurant.area}, {restaurant.city}</p>
            <p className="text-xs text-slate-600">Hours: {restaurant.openingTime} – {restaurant.closingTime} • FSSAI: {restaurant.fssaiNumber || "Pending"}</p>
            <p className="text-xs text-slate-600">Cuisines: {(restaurant.cuisines || []).join(", ")}</p>
          </div>
        )}
      </main>
    </div>
  );
}
