import React, { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { apiRequest, clearTokens, getAccessToken, setTokens, SOCKET_URL } from "./lib/api";
import { SplashScreen } from "./components/SplashScreen";
import { DineFastLogo } from "./components/DineFastLogo";

type Tab = "DASHBOARD" | "REPORTS" | "ORDERS" | "RESTAURANTS" | "RIDERS" | "CUSTOMERS" | "CITIES" | "MARKETING" | "SUPPORT" | "SETTLEMENTS" | "FRAUD" | "AUDIT" | "CONFIG";

export default function App() {
  const [token, setToken] = useState<string | null>(getAccessToken());
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [curPass, setCurPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [passMsg, setPassMsg] = useState("");
  const [authError, setAuthError] = useState("");
  const [healthState, setHealthState] = useState<"CHECKING" | "OK" | "DB_OFF" | "API_OFF">("CHECKING");

  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";
    fetch(`${apiBase}/health`)
      .then(async (r) => setHealthState(r.ok ? "OK" : "DB_OFF"))
      .catch(() => setHealthState("API_OFF"));
  }, []);
  const [tab, setTab] = useState<Tab>("DASHBOARD");
  const [errorMsg, setErrorMsg] = useState("");
  const [toast, setToast] = useState("");

  const [dash, setDash] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [riders, setRiders] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [banners, setBanners] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [settlements, setSettlements] = useState<any[]>([]);
  const [fraudFlags, setFraudFlags] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [report, setReport] = useState<any>(null);
  const [cities, setCities] = useState<any[]>([]);
  const [cityName, setCityName] = useState("");
  const [cityState, setCityState] = useState("");
  const [zoneCityId, setZoneCityId] = useState("");
  const [zoneName, setZoneName] = useState("");
  const [zonePincode, setZonePincode] = useState("");
  const [zoneFee, setZoneFee] = useState("29");
  const [zoneMinOrder, setZoneMinOrder] = useState("99");
  const [assignChoice, setAssignChoice] = useState<Record<string, string>>({});
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});
  const [utrDraft, setUtrDraft] = useState<Record<string, string>>({});
  const [routeAccDraft, setRouteAccDraft] = useState<Record<string, string>>({});

  // Config & Marketing forms
  const [cfg, setCfg] = useState({ deliveryFee: 29, platformFee: 6, gstPercent: 5, defaultCommission: 18, riderBaseEarning: 30, bannerMessage: "" });
  const [cpCode, setCpCode] = useState("");
  const [cpTitle, setCpTitle] = useState("");
  const [cpType, setCpType] = useState("FLAT");
  const [cpVal, setCpVal] = useState("50");
  const [bannerTitle, setBannerTitle] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const loadAll = async () => {
    try {
      setErrorMsg("");
      const [d, o, r, ri, u, c, b, t, st, ff, al, rp, ct] = await Promise.all([
        apiRequest("/admin/dashboard"),
        apiRequest("/admin/orders"),
        apiRequest("/admin/restaurants"),
        apiRequest("/admin/riders"),
        apiRequest("/admin/users"),
        apiRequest("/admin/coupons"),
        apiRequest("/admin/banners"),
        apiRequest("/admin/tickets"),
        apiRequest("/admin/settlements"),
        apiRequest("/admin/fraud-flags"),
        apiRequest("/admin/audit-logs"),
        apiRequest("/admin/reports"),
        apiRequest("/admin/cities"),
      ]);
      setDash(d);
      setOrders(o);
      setRestaurants(r);
      setRiders(ri);
      setUsers(u);
      setCoupons(c);
      setBanners(b);
      setTickets(t);
      setSettlements(st);
      setFraudFlags(ff);
      setAuditLogs(al);
      setReport(rp);
      setCities(ct || []);
      if (ct?.length && !zoneCityId) setZoneCityId(ct[0].id);
      if (d?.config) {
        setCfg({
          deliveryFee: Number(d.config.deliveryFee),
          platformFee: Number(d.config.platformFee),
          gstPercent: Number(d.config.gstPercent),
          defaultCommission: Number(d.config.defaultCommission),
          riderBaseEarning: Number(d.config.riderBaseEarning),
          bannerMessage: d.config.bannerMessage || "",
        });
      }
    } catch (err: any) {
      const msg = String(err?.message || "");
      if (msg.toLowerCase().includes("token") || msg.toLowerCase().includes("unauthorized") || msg.includes("401")) {
        clearTokens();
        setToken(null);
        setAuthError("Session expired — please sign in again.");
        return;
      }
      setErrorMsg(msg);
    }
  };

  useEffect(() => {
    if (!token) return;
    loadAll();
    const socket = io(SOCKET_URL, { auth: { token } });
    socket.on("order:new", () => {
      showToast("🔔 New order placed on DINE FAST!");
      loadAll();
    });
    return () => {
      socket.disconnect();
    };
  }, [token]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (!["ADMIN", "STAFF"].includes(data.user.role)) throw new Error("Admin or Staff account required.");
      setTokens(data.accessToken, data.refreshToken);
      setToken(data.accessToken);
    } catch (err: any) {
      setAuthError(err.message);
    }
  };

  const setRestApproval = async (id: string, status: string) => {
    await apiRequest(`/admin/restaurants/${id}/approval`, { method: "PATCH", body: JSON.stringify({ status }) });
    showToast(`Restaurant marked ${status}`);
    await loadAll();
  };

  const savePayoutAccount = async (restId: string) => {
    const razorpayAccountId = (routeAccDraft[restId] || "").trim();
    if (!razorpayAccountId) return;
    try {
      await apiRequest(`/admin/restaurants/${restId}/payout-account`, {
        method: "PATCH",
        body: JSON.stringify({ razorpayAccountId }),
      });
      showToast("Razorpay Route account saved");
      await loadAll();
    } catch (err: any) {
      const msg = String(err?.message || "");
      if (msg.toLowerCase().includes("token") || msg.toLowerCase().includes("unauthorized") || msg.includes("401")) {
        clearTokens();
        setToken(null);
        setAuthError("Session expired — please sign in again.");
        return;
      }
      setErrorMsg(msg);
    }
  };

  const generateSettlements = async () => {
    try {
      const created = await apiRequest("/admin/settlements/generate", { method: "POST" });
      showToast(
        Array.isArray(created) && created.length > 0
          ? `Created ${created.length} settlement batch(es)`
          : "No unsettled delivered orders found",
      );
      await loadAll();
    } catch (err: any) {
      const msg = String(err?.message || "");
      if (msg.toLowerCase().includes("token") || msg.toLowerCase().includes("unauthorized") || msg.includes("401")) {
        clearTokens();
        setToken(null);
        setAuthError("Session expired — please sign in again.");
        return;
      }
      setErrorMsg(msg);
    }
  };

  const triggerPayout = async (settlementId: string, mode: "RAZORPAY_ROUTE" | "MANUAL") => {
    try {
      const referenceId = (utrDraft[settlementId] || "").trim();
      const res = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"}/admin/settlements/${settlementId}/payout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getAccessToken()}`,
        },
        body: JSON.stringify({ mode, referenceId: referenceId || undefined }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "Payout failed");
      showToast(json?.message || "Payout updated");
      setUtrDraft((prev) => ({ ...prev, [settlementId]: "" }));
      await loadAll();
    } catch (err: any) {
      const msg = String(err?.message || "");
      if (msg.toLowerCase().includes("token") || msg.toLowerCase().includes("unauthorized") || msg.includes("401")) {
        clearTokens();
        setToken(null);
        setAuthError("Session expired — please sign in again.");
        return;
      }
      setErrorMsg(msg);
    }
  };

  const setRiderApproval = async (id: string, status: string) => {
    await apiRequest(`/admin/riders/${id}/approval`, { method: "PATCH", body: JSON.stringify({ status }) });
    showToast(`Rider marked ${status}`);
    await loadAll();
  };

  const assignRider = async (orderId: string) => {
    const partnerId = assignChoice[orderId];
    if (!partnerId) return;
    await apiRequest(`/admin/orders/${orderId}/assign-rider`, { method: "POST", body: JSON.stringify({ partnerId }) });
    showToast("Rider manually assigned");
    await loadAll();
  };

  const approveRefund = async (refundId: string) => {
    await apiRequest(`/admin/refunds/${refundId}/approve`, { method: "POST" });
    showToast("Refund initiated");
    await loadAll();
  };

  const toggleGlobalOrders = async () => {
    await apiRequest("/admin/config", { method: "PATCH", body: JSON.stringify({ ordersEnabled: !dash?.config?.ordersEnabled }) });
    showToast("Global ordering switch updated");
    await loadAll();
  };

  const saveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/admin/config", { method: "PATCH", body: JSON.stringify(cfg) });
    showToast("Platform fees & taxes updated");
    await loadAll();
  };

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/admin/coupons", {
      method: "POST",
      body: JSON.stringify({ code: cpCode.toUpperCase(), title: cpTitle, type: cpType, value: Number(cpVal), minOrder: 149 }),
    });
    setCpCode("");
    setCpTitle("");
    showToast("Coupon created");
    await loadAll();
  };

  const createBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/admin/banners", { method: "POST", body: JSON.stringify({ title: bannerTitle }) });
    setBannerTitle("");
    showToast("Homepage banner added");
    await loadAll();
  };

  const toggleUserStatus = async (id: string, isActive: boolean) => {
    try {
      await apiRequest(`/admin/users/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !isActive }),
      });
      showToast(isActive ? "User blocked & signed out" : "User unblocked");
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to update user status");
    }
  };

  const changeOwnerPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg("");
    try {
      await apiRequest("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: curPass, newPassword: newPass }),
      });
      setCurPass("");
      setNewPass("");
      setPassMsg("Password changed! All other sessions have been logged out.");
      showToast("Owner password updated securely");
    } catch (err: any) {
      setPassMsg(err?.message || "Failed to change password");
    }
  };

  const replyTicket = async (id: string, status: string) => {
    const message = (replyDraft[id] || "").trim();
    if (!message) return;
    await apiRequest(`/admin/tickets/${id}/reply`, { method: "POST", body: JSON.stringify({ message, status }) });
    setReplyDraft((d) => ({ ...d, [id]: "" }));
    showToast("Ticket updated");
    await loadAll();
  };

  const addCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityName.trim() || !cityState.trim()) return;
    await apiRequest("/admin/cities", {
      method: "POST",
      body: JSON.stringify({ name: cityName.trim(), state: cityState.trim() }),
    });
    setCityName("");
    setCityState("");
    showToast("City added / activated");
    await loadAll();
  };

  const toggleCity = async (id: string, isActive: boolean) => {
    await apiRequest(`/admin/cities/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !isActive }),
    });
    showToast(isActive ? "City paused" : "City activated");
    await loadAll();
  };

  const addZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneCityId || !zoneName.trim()) return;
    await apiRequest("/admin/zones", {
      method: "POST",
      body: JSON.stringify({
        cityId: zoneCityId,
        name: zoneName.trim(),
        pincode: zonePincode.trim() || undefined,
        deliveryFee: Number(zoneFee) || 29,
        minOrder: Number(zoneMinOrder) || 99,
      }),
    });
    setZoneName("");
    setZonePincode("");
    showToast("Delivery zone added");
    await loadAll();
  };

  const toggleZone = async (id: string, isActive: boolean) => {
    await apiRequest(`/admin/zones/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !isActive }),
    });
    showToast(isActive ? "Zone paused" : "Zone activated");
    await loadAll();
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-700">
        <SplashScreen subtitle="Super Admin Panel" />
        <form onSubmit={handleLogin} className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl space-y-5">
          <div className="flex items-center justify-center">
            <DineFastLogo size={46} subtitle="Super Admin • India" />
          </div>
          {healthState !== "CHECKING" && healthState !== "OK" && (
            <div className="bg-amber-50 border border-amber-300 text-amber-900 text-xs rounded-xl p-3 font-medium">
              {healthState === "DB_OFF"
                ? "Backend running, lekin PostgreSQL connected nahi hai. Docker chalu karo ya Neon/Supabase DATABASE_URL backend/.env mein daalo."
                : "Backend API (port 5000) abhi offline hai. START_DINEFAST.bat se API window check karo."}
            </div>
          )}
          {authError && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl p-3">{authError}</div>}
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required placeholder="Admin Email" className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm" />
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required placeholder="Password" className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm" />
          <button className="w-full py-3 rounded-xl bg-[#FC8019] hover:bg-orange-600 text-white font-bold text-sm">Sign in as Super Admin</button>
          <p className="text-[11px] text-center text-slate-400">Private Owner Control Room • Authorized access only</p>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-200/80">
      <SplashScreen subtitle="Super Admin Panel • India" />
      {toast && <div className="fixed top-4 right-4 z-50 bg-slate-900 text-[#FACC15] px-4 py-2.5 rounded-xl text-xs font-bold shadow-lg">{toast}</div>}
      <header className="bg-[#18181B] text-white sticky top-0 z-20 border-b border-zinc-700 shadow-md">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <DineFastLogo dark size={38} subtitle="Pan-India Operations & Revenue Control" />
          <div className="flex items-center gap-2">
            <button onClick={toggleGlobalOrders} disabled={!dash} className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${!dash ? "bg-zinc-700 text-zinc-300" : dash.config?.ordersEnabled ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"}`}>
              {!dash ? "Connecting..." : dash.config?.ordersEnabled ? "● Orders LIVE" : "■ Orders PAUSED"}
            </button>
            <button onClick={() => { clearTokens(); setToken(null); }} className="px-3 py-1.5 rounded-xl border border-zinc-600 text-xs font-bold hover:bg-zinc-800">Logout</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-5 space-y-5">
        {errorMsg && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 text-xs">{errorMsg}</div>}

        <div className="flex flex-wrap gap-2">
          {(["DASHBOARD", "REPORTS", "ORDERS", "RESTAURANTS", "RIDERS", "CUSTOMERS", "CITIES", "MARKETING", "SUPPORT", "SETTLEMENTS", "FRAUD", "AUDIT", "CONFIG"] as Tab[]).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-xl text-xs font-black transition ${tab === t ? "bg-[#FACC15] text-[#0F172A] shadow-sm" : "bg-white border border-slate-200 text-slate-700 hover:border-yellow-400"}`}>
              {t}
            </button>
          ))}
        </div>

        {tab === "DASHBOARD" && dash && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Orders", value: dash.totalOrders },
              { label: "Active Live Orders", value: dash.activeOrders },
              { label: "Gross Order Value", value: `₹${Math.round(dash.gov)}` },
              { label: "Platform Revenue", value: `₹${Math.round(dash.platformRevenue)}`, orange: true },
              { label: "Customers", value: dash.customers },
              { label: "Restaurants", value: dash.restaurants },
              { label: "Delivery Partners", value: dash.riders },
              { label: "Open Tickets / Fraud", value: `${dash.openTickets} / ${dash.fraudFlags}` },
            ].map((k) => (
              <div key={k.label} className={`rounded-2xl p-5 border ${k.orange ? "bg-orange-50 border-orange-300" : "bg-white border-slate-200"}`}>
                <div className="text-xs text-slate-500">{k.label}</div>
                <div className={`text-2xl font-black mt-1 ${k.orange ? "text-[#CA8A04]" : "text-slate-900"}`}>{k.value}</div>
              </div>
            ))}
          </div>
        )}

        {tab === "REPORTS" && report && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-yellow-50 border border-yellow-300 rounded-2xl p-4">
              <div>
                <h2 className="font-black text-base text-[#0F172A]">Business Reports &amp; Analytics (Real DB Data)</h2>
                <p className="text-xs text-slate-600">Orders, revenue split, Monthly/Yearly subscriptions, venue types &amp; Indore zone breakdown</p>
              </div>
              <button
                onClick={() => {
                  const rows = [
                    ["Metric", "Value"],
                    ["All Orders", report.totals.allOrders],
                    ["Delivered Orders", report.totals.deliveredOrders],
                    ["Cancelled Orders", report.totals.cancelledOrders],
                    ["Gross Order Value (INR)", Math.round(report.totals.gov)],
                    ["Commission Revenue (INR)", Math.round(report.totals.totalCommission)],
                    ["Platform Fee Revenue (INR)", Math.round(report.totals.totalPlatformFee)],
                    ["GST Collected (INR)", Math.round(report.totals.totalGst)],
                    ["Restaurant Payable (INR)", Math.round(report.totals.totalRestPayable)],
                    ["Rider Payout (INR)", Math.round(report.totals.totalRiderPayout)],
                    ["Subscriptions Total", report.subscriptions.total],
                    ["Monthly Subscriptions", report.subscriptions.monthlyCount],
                    ["Yearly Subscriptions", report.subscriptions.yearlyCount],
                    ["Subscription Value (INR)", Math.round(report.subscriptions.totalSubscriptionValue)],
                  ];
                  const csv = rows.map((r) => r.join(",")).join("\n");
                  const blob = new Blob([csv], { type: "text/csv" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "dinefast-report.csv";
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-4 py-2 rounded-xl bg-[#0F172A] text-[#FACC15] text-xs font-black"
              >
                Download CSV Report ↓
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              {[
                { label: "Delivered / Cancelled", value: `${report.totals.deliveredOrders} / ${report.totals.cancelledOrders}` },
                { label: "Avg Order Value", value: `₹${Math.round(report.totals.avgOrderValue)}` },
                { label: "Commission Earned", value: `₹${Math.round(report.totals.totalCommission)}` },
                { label: "Platform Fees", value: `₹${Math.round(report.totals.totalPlatformFee)}` },
                { label: "GST (Tax)", value: `₹${Math.round(report.totals.totalGst)}` },
                { label: "Restaurant Payable", value: `₹${Math.round(report.totals.totalRestPayable)}` },
                { label: "Active Subscriptions", value: `${report.subscriptions.active} (M:${report.subscriptions.monthlyCount} / Y:${report.subscriptions.yearlyCount})` },
                { label: "Subscription Revenue", value: `₹${Math.round(report.subscriptions.totalSubscriptionValue)}` },
              ].map((m) => (
                <div key={m.label} className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-slate-500">{m.label}</div>
                  <div className="text-lg font-black text-[#0F172A] mt-1">{m.value}</div>
                </div>
              ))}
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
                <h3 className="font-black text-sm">Venues by Category</h3>
                {(report.byVenue || []).map((v: any) => (
                  <div key={v.venueType} className="flex justify-between border-b border-slate-100 py-1.5">
                    <span className="font-bold">{v.venueType}</span>
                    <span>{v.count} listed • Rev ₹{Math.round(v.revenue)}</span>
                  </div>
                ))}
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
                <h3 className="font-black text-sm">City / Area Breakdown</h3>
                {(report.byArea || []).length === 0 ? (
                  <div className="text-slate-400 py-4 text-center">No delivered orders yet.</div>
                ) : (
                  report.byArea.map((a: any) => (
                    <div key={a.area} className="flex justify-between border-b border-slate-100 py-1.5">
                      <span className="font-bold">{a.area}</span>
                      <span>{a.orders} orders • GOV ₹{Math.round(a.gov)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
              <h3 className="font-black text-sm">Top Performing Kitchens</h3>
              {(report.topRestaurants || []).length === 0 ? (
                <div className="text-slate-400 py-4 text-center">Complete orders to populate top restaurant rankings.</div>
              ) : (
                report.topRestaurants.map((r: any, idx: number) => (
                  <div key={r.name + idx} className="flex justify-between border-b border-slate-100 py-1.5">
                    <span className="font-bold">#{idx + 1} {r.name} ({r.area})</span>
                    <span>{r.orders} orders • Sales ₹{Math.round(r.sales)} • Comm ₹{Math.round(r.commission)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "ORDERS" && (
          <div className="space-y-3">
            {orders.map((o) => (
              <div key={o.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-sm">#{o.orderNumber}</span>
                    <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-800 font-bold">{o.status}</span>
                    <span className="text-slate-500">{o.restaurant?.name} → {o.user?.name}</span>
                  </div>
                  <div className="text-slate-600 mt-1">
                    Total ₹{o.totalAmount} • Comm ₹{o.commissionAmount} • Rest ₹{o.restaurantPayable} • Rider ₹{o.riderEarning}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {o.status !== "DELIVERED" && o.status !== "CANCELLED" && (
                    <>
                      <select value={assignChoice[o.id] || ""} onChange={(e) => setAssignChoice((p) => ({ ...p, [o.id]: e.target.value }))} className="border rounded-xl px-2.5 py-1.5">
                        <option value="">Assign Rider...</option>
                        {riders.filter((r) => r.approvalStatus === "APPROVED").map((r) => <option key={r.id} value={r.id}>{r.user?.name}</option>)}
                      </select>
                      <button onClick={() => assignRider(o.id)} className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold">Assign</button>
                    </>
                  )}
                  {(o.refunds || []).filter((rf: any) => rf.status === "REQUESTED").map((rf: any) => (
                    <button key={rf.id} onClick={() => approveRefund(rf.id)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold">Approve Refund</button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "RESTAURANTS" && (
          <div className="space-y-3">
            {restaurants.map((r) => (
              <div key={r.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-sm">{r.name} <span className="text-slate-400">({r.area})</span></div>
                  <div className="text-slate-500">Owner: {r.owner?.name} • FSSAI: {r.fssaiNumber || "Missing"} • Status: <strong>{r.approvalStatus}</strong></div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={routeAccDraft[r.id] ?? (r.razorpayAccountId || "")}
                    onChange={(e) => setRouteAccDraft((p) => ({ ...p, [r.id]: e.target.value }))}
                    placeholder="Route ID (acc_...)"
                    className="border rounded-xl px-2.5 py-1.5 text-xs w-40"
                  />
                  <button onClick={() => savePayoutAccount(r.id)} className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold">Save Route ID</button>
                  <button onClick={() => setRestApproval(r.id, "APPROVED")} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold">Approve</button>
                  <button onClick={() => setRestApproval(r.id, "SUSPENDED")} className="px-3 py-1.5 rounded-xl border border-rose-300 text-rose-700 font-bold">Suspend</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "RIDERS" && (
          <div className="space-y-3">
            {riders.map((r) => (
              <div key={r.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-sm">{r.user?.name} ({r.vehicleType})</div>
                  <div className="text-slate-500">DL: {r.licenseNumber || "Pending"} • Online: {r.isOnline ? "YES" : "NO"} • Trips: {r.totalTrips} • Status: <strong>{r.approvalStatus}</strong></div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setRiderApproval(r.id, "APPROVED")} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold">Approve</button>
                  <button onClick={() => setRiderApproval(r.id, "SUSPENDED")} className="px-3 py-1.5 rounded-xl border border-rose-300 text-rose-700 font-bold">Suspend</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "CUSTOMERS" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-500 border-b">
                  <th className="py-2">Name</th><th>Phone</th><th>Email</th><th>Role</th><th>Points</th><th>Status</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-slate-100">
                    <td className="py-2 font-semibold">{u.name}</td>
                    <td>{u.phone}</td>
                    <td>{u.email || "-"}</td>
                    <td>{u.role}</td>
                    <td>{u.rewardPoints}</td>
                    <td>
                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${u.isActive ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"}`}>
                        {u.isActive ? "ACTIVE" : "BLOCKED"}
                      </span>
                    </td>
                    <td>
                      {u.role !== "ADMIN" && (
                        <button
                          onClick={() => toggleUserStatus(u.id, u.isActive)}
                          className={`px-2.5 py-1 rounded-lg font-bold text-[10px] ${u.isActive ? "bg-rose-600 text-white" : "bg-emerald-600 text-white"}`}
                        >
                          {u.isActive ? "Block" : "Unblock"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "MARKETING" && (
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h3 className="font-black text-sm">Coupons</h3>
              <form onSubmit={createCoupon} className="grid grid-cols-2 gap-2 text-xs">
                <input value={cpCode} onChange={(e) => setCpCode(e.target.value.toUpperCase())} required placeholder="CODE" className="border rounded-xl px-3 py-2 font-bold uppercase" />
                <input value={cpTitle} onChange={(e) => setCpTitle(e.target.value)} required placeholder="Title" className="border rounded-xl px-3 py-2" />
                <select value={cpType} onChange={(e) => setCpType(e.target.value)} className="border rounded-xl px-3 py-2">
                  <option value="FLAT">Flat ₹</option>
                  <option value="PERCENT">Percent %</option>
                  <option value="FREE_DELIVERY">Free Delivery</option>
                </select>
                <input value={cpVal} onChange={(e) => setCpVal(e.target.value)} type="number" placeholder="Value" className="border rounded-xl px-3 py-2" />
                <button className="col-span-2 py-2 rounded-xl bg-[#FACC15] text-[#0F172A] font-bold">Add Coupon</button>
              </form>
              <div className="space-y-2 text-xs">{coupons.map((c) => <div key={c.id} className="flex justify-between border-t pt-2"><strong>{c.code}</strong><span>{c.title}</span></div>)}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h3 className="font-black text-sm">Homepage Banners</h3>
              <form onSubmit={createBanner} className="flex gap-2 text-xs">
                <input value={bannerTitle} onChange={(e) => setBannerTitle(e.target.value)} required placeholder="Banner title" className="flex-1 border rounded-xl px-3 py-2" />
                <button className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold">Add</button>
              </form>
              <div className="space-y-2 text-xs">{banners.map((b) => <div key={b.id} className="border-t pt-2 font-semibold">{b.title}</div>)}</div>
            </div>
          </div>
        )}

        {tab === "SUPPORT" && (
          <div className="space-y-3">
            {tickets.length === 0 ? <div className="bg-white border border-dashed rounded-2xl p-8 text-center text-xs text-slate-500">No support tickets.</div> : tickets.map((t) => (
              <div key={t.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex justify-between"><strong>#{t.ticketNo} • {t.subject}</strong><span className="px-2 py-0.5 rounded bg-orange-100 text-orange-800 font-bold">{t.status}</span></div>
                <div className="text-slate-600">{t.user?.name}: {t.messages?.[0]?.body}</div>
                <div className="flex gap-2">
                  <input value={replyDraft[t.id] || ""} onChange={(e) => setReplyDraft((d) => ({ ...d, [t.id]: e.target.value }))} placeholder="Reply..." className="flex-1 border rounded-xl px-3 py-1.5" />
                  <button onClick={() => replyTicket(t.id, "RESOLVED")} className="px-3 py-1.5 rounded-xl bg-[#FACC15] text-[#0F172A] font-bold">Resolve</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "SETTLEMENTS" && (
          <div className="space-y-4">
            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="font-black text-slate-900">Razorpay Route &amp; Manual Bank Settlements</div>
                <p className="text-slate-600">
                  Real bank auto-transfers require Razorpay Route KYC approval + <code>RAZORPAY_ROUTE_ENABLED=true</code> in <code>backend/.env</code>. Otherwise, record verified manual NEFT/IMPS UTRs safely.
                </p>
              </div>
              <button onClick={generateSettlements} className="px-4 py-2 rounded-xl bg-[#FACC15] text-[#0F172A] font-bold shrink-0">
                + Generate Settlement Batches
              </button>
            </div>
            {settlements.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center text-xs text-slate-500">
                No settlement batches generated yet. Deliver an order first, then click <strong>Generate Settlement Batches</strong>.
              </div>
            ) : settlements.map((s) => (
              <div key={s.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm">{s.restaurant?.name}</strong>
                    <span className={`px-2 py-0.5 rounded font-bold ${s.status === "PAID" ? "bg-emerald-100 text-emerald-800" : "bg-orange-100 text-orange-800"}`}>
                      {s.status}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">{s.payoutMode}</span>
                  </div>
                  <div className="text-slate-600">
                    Gross ₹{s.grossSales} • Comm ₹{s.commission} • <strong>Net Payable ₹{s.netPayable}</strong>
                    {s.referenceId ? ` • UTR: ${s.referenceId}` : ""}
                    {s.razorpayTransferId ? ` • Transfer: ${s.razorpayTransferId}` : ""}
                  </div>
                </div>
                {s.status !== "PAID" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => triggerPayout(s.id, "RAZORPAY_ROUTE")}
                      className="px-3 py-1.5 rounded-xl bg-[#FACC15] text-[#0F172A] font-bold"
                    >
                      Pay via Route
                    </button>
                    <input
                      value={utrDraft[s.id] || ""}
                      onChange={(e) => setUtrDraft((p) => ({ ...p, [s.id]: e.target.value }))}
                      placeholder="Bank UTR Ref"
                      className="border rounded-xl px-2.5 py-1.5 w-32"
                    />
                    <button
                      onClick={() => triggerPayout(s.id, "MANUAL")}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold"
                    >
                      Mark Paid (UTR)
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === "FRAUD" && (
          <div className="space-y-3">
            {fraudFlags.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center text-xs text-slate-500">No open fraud flags.</div>
            ) : fraudFlags.map((f) => (
              <div key={f.id} className="bg-white border border-rose-200 rounded-2xl p-4 flex justify-between items-center text-xs">
                <div><strong className="text-rose-700">{f.severity}</strong> • {f.reason}</div>
                <span className="px-2 py-0.5 rounded bg-slate-100 font-bold">{f.status}</span>
              </div>
            ))}
          </div>
        )}

        {tab === "AUDIT" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
            {auditLogs.length === 0 ? <div className="text-slate-500 text-center py-6">No audit entries yet.</div> : auditLogs.map((a) => (
              <div key={a.id} className="flex justify-between border-b border-slate-100 pb-2">
                <span><strong>{a.action}</strong> on {a.entity}</span>
                <span className="text-slate-400">{new Date(a.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}

        {tab === "CITIES" && (
          <div className="space-y-5 text-xs">
            <div className="grid md:grid-cols-2 gap-4">
              <form onSubmit={addCity} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <h3 className="font-black text-sm">Add New City (All India)</h3>
                <div className="grid sm:grid-cols-2 gap-2">
                  <input value={cityName} onChange={(e) => setCityName(e.target.value)} required placeholder="City Name (e.g. Nagpur)" className="border rounded-xl px-3 py-2" />
                  <input value={cityState} onChange={(e) => setCityState(e.target.value)} required placeholder="State (e.g. Maharashtra)" className="border rounded-xl px-3 py-2" />
                </div>
                <button className="px-4 py-2 rounded-xl bg-[#FACC15] text-[#0F172A] font-black">+ Add City</button>
              </form>

              <form onSubmit={addZone} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <h3 className="font-black text-sm">Add Delivery Zone</h3>
                <div className="grid sm:grid-cols-2 gap-2">
                  <select value={zoneCityId} onChange={(e) => setZoneCityId(e.target.value)} required className="border rounded-xl px-3 py-2">
                    <option value="">Select City</option>
                    {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <input value={zoneName} onChange={(e) => setZoneName(e.target.value)} required placeholder="Area / Zone Name" className="border rounded-xl px-3 py-2" />
                  <input value={zonePincode} onChange={(e) => setZonePincode(e.target.value)} placeholder="Pincode (optional)" className="border rounded-xl px-3 py-2" />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" value={zoneFee} onChange={(e) => setZoneFee(e.target.value)} placeholder="Fee ₹" className="border rounded-xl px-3 py-2" />
                    <input type="number" value={zoneMinOrder} onChange={(e) => setZoneMinOrder(e.target.value)} placeholder="Min ₹" className="border rounded-xl px-3 py-2" />
                  </div>
                </div>
                <button className="px-4 py-2 rounded-xl bg-slate-900 text-[#FACC15] font-black">+ Add Zone</button>
              </form>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {cities.map((c) => (
                <div key={c.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-black text-sm">{c.name}</div>
                      <div className="text-[11px] text-slate-500">{c.state} • {(c.zones || []).length} zones</div>
                    </div>
                    <button
                      onClick={() => toggleCity(c.id, c.isActive)}
                      className={`px-2.5 py-1 rounded-lg font-bold text-[10px] ${c.isActive ? "bg-emerald-100 text-emerald-800" : "bg-zinc-200 text-zinc-600"}`}
                    >
                      {c.isActive ? "ACTIVE" : "PAUSED"}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(c.zones || []).map((z: any) => (
                      <button
                        key={z.id}
                        onClick={() => toggleZone(z.id, z.isActive)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${z.isActive ? "bg-yellow-50 border-yellow-300 text-slate-900" : "bg-zinc-100 border-zinc-200 text-zinc-400 line-through"}`}
                        title="Click to pause/activate zone"
                      >
                        {z.name}{z.pincode ? ` (${z.pincode})` : ""}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "CONFIG" && (
          <div className="grid md:grid-cols-2 gap-4 items-start">
            <form onSubmit={saveConfig} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-xs">
              <h3 className="font-black text-base">Platform Fees, Taxes &amp; Commission</h3>
              <div className="grid grid-cols-2 gap-3">
                <label>Delivery Fee (₹)<input type="number" value={cfg.deliveryFee} onChange={(e) => setCfg({ ...cfg, deliveryFee: Number(e.target.value) })} className="w-full border rounded-xl px-3 py-2 mt-1" /></label>
                <label>Platform Fee (₹)<input type="number" value={cfg.platformFee} onChange={(e) => setCfg({ ...cfg, platformFee: Number(e.target.value) })} className="w-full border rounded-xl px-3 py-2 mt-1" /></label>
                <label>GST %<input type="number" value={cfg.gstPercent} onChange={(e) => setCfg({ ...cfg, gstPercent: Number(e.target.value) })} className="w-full border rounded-xl px-3 py-2 mt-1" /></label>
                <label>Default Commission %<input type="number" value={cfg.defaultCommission} onChange={(e) => setCfg({ ...cfg, defaultCommission: Number(e.target.value) })} className="w-full border rounded-xl px-3 py-2 mt-1" /></label>
                <label className="col-span-2">Rider Base Payout (₹)<input type="number" value={cfg.riderBaseEarning} onChange={(e) => setCfg({ ...cfg, riderBaseEarning: Number(e.target.value) })} className="w-full border rounded-xl px-3 py-2 mt-1" /></label>
                <label className="col-span-2">Homepage Announcement Banner<input value={cfg.bannerMessage} onChange={(e) => setCfg({ ...cfg, bannerMessage: e.target.value })} className="w-full border rounded-xl px-3 py-2 mt-1" /></label>
              </div>
              <button className="px-5 py-2.5 rounded-xl bg-[#FACC15] text-[#0F172A] font-bold">Save Platform Settings</button>
            </form>

            <form onSubmit={changeOwnerPassword} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-xs">
              <div>
                <h3 className="font-black text-base">Owner Password Security</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">Changing your password immediately signs out all other logged-in devices.</p>
              </div>
              <label className="block">Current Password
                <input type="password" required value={curPass} onChange={(e) => setCurPass(e.target.value)} className="w-full border rounded-xl px-3 py-2 mt-1" />
              </label>
              <label className="block">New Password (min 8 chars)
                <input type="password" required minLength={8} value={newPass} onChange={(e) => setNewPass(e.target.value)} className="w-full border rounded-xl px-3 py-2 mt-1" />
              </label>
              {passMsg && <div className="bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-800">{passMsg}</div>}
              <button className="px-5 py-2.5 rounded-xl bg-[#18181B] text-[#FACC15] font-bold">Update Owner Password</button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
