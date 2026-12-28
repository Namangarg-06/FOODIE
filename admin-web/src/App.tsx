import React, { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { apiRequest, clearTokens, getAccessToken, setTokens, SOCKET_URL } from "./lib/api";
import { SplashScreen } from "./components/SplashScreen";

type Tab = "DASHBOARD" | "ORDERS" | "RESTAURANTS" | "RIDERS" | "CUSTOMERS" | "MARKETING" | "SUPPORT" | "SETTLEMENTS" | "FRAUD" | "AUDIT" | "CONFIG";

export default function App() {
  const [token, setToken] = useState<string | null>(getAccessToken());
  const [email, setEmail] = useState("admin@dinefast.in");
  const [password, setPassword] = useState("Admin@123");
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
  const [assignChoice, setAssignChoice] = useState<Record<string, string>>({});
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});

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
      const [d, o, r, ri, u, c, b, t, st, ff, al] = await Promise.all([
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
      setErrorMsg(err.message);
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

  const replyTicket = async (id: string, status: string) => {
    const message = (replyDraft[id] || "").trim();
    if (!message) return;
    await apiRequest(`/admin/tickets/${id}/reply`, { method: "POST", body: JSON.stringify({ message, status }) });
    setReplyDraft((d) => ({ ...d, [id]: "" }));
    showToast("Ticket updated");
    await loadAll();
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-slate-800 to-orange-950">
        <SplashScreen subtitle="Super Admin Panel" />
        <form onSubmit={handleLogin} className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#FC8019] text-white font-black text-xl flex items-center justify-center">D</div>
            <div>
              <h1 className="text-xl font-black text-slate-900">DINE FAST Admin</h1>
              <p className="text-xs text-slate-500">Super Admin Command Center • Indore</p>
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
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required placeholder="Admin Email" className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm" />
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required placeholder="Password" className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm" />
          <button className="w-full py-3 rounded-xl bg-[#FC8019] hover:bg-orange-600 text-white font-bold text-sm">Sign in as Super Admin</button>
          <p className="text-[11px] text-center text-slate-400">Seeded login: admin@dinefast.in / Admin@123</p>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <SplashScreen subtitle="Super Admin Panel" />
      {toast && <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-lg">{toast}</div>}
      <header className="bg-slate-900 text-white sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#FC8019] font-black flex items-center justify-center">D</div>
            <div>
              <div className="font-black text-sm">DINE FAST — Super Admin</div>
              <div className="text-[10px] text-slate-400">Indore Operations &amp; Revenue Control</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={toggleGlobalOrders} className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${dash?.config?.ordersEnabled ? "bg-emerald-600" : "bg-rose-600"}`}>
              {dash?.config?.ordersEnabled ? "● Orders LIVE" : "■ Orders PAUSED"}
            </button>
            <button onClick={() => { clearTokens(); setToken(null); }} className="px-3 py-1.5 rounded-xl border border-slate-700 text-xs font-bold">Logout</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-5 space-y-5">
        {errorMsg && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 text-xs">{errorMsg}</div>}

        <div className="flex flex-wrap gap-2">
          {(["DASHBOARD", "ORDERS", "RESTAURANTS", "RIDERS", "CUSTOMERS", "MARKETING", "SUPPORT", "SETTLEMENTS", "FRAUD", "AUDIT", "CONFIG"] as Tab[]).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-xl text-xs font-bold transition ${tab === t ? "bg-[#FC8019] text-white" : "bg-white border border-slate-200 text-slate-700"}`}>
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
                <div className={`text-2xl font-black mt-1 ${k.orange ? "text-[#FC8019]" : "text-slate-900"}`}>{k.value}</div>
              </div>
            ))}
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
                <div className="flex gap-2">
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
              <thead><tr className="text-left text-slate-500 border-b"><th className="py-2">Name</th><th>Phone</th><th>Email</th><th>Role</th><th>Points</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-slate-100"><td className="py-2 font-semibold">{u.name}</td><td>{u.phone}</td><td>{u.email || "-"}</td><td>{u.role}</td><td>{u.rewardPoints}</td></tr>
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
                <button className="col-span-2 py-2 rounded-xl bg-[#FC8019] text-white font-bold">Add Coupon</button>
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
                  <button onClick={() => replyTicket(t.id, "RESOLVED")} className="px-3 py-1.5 rounded-xl bg-[#FC8019] text-white font-bold">Resolve</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "SETTLEMENTS" && (
          <div className="space-y-3">
            {settlements.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center text-xs text-slate-500">No settlement batches generated yet.</div>
            ) : settlements.map((s) => (
              <div key={s.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap justify-between items-center text-xs">
                <div><strong>{s.restaurant?.name}</strong> • Gross ₹{s.grossSales} • Comm ₹{s.commission} • Net ₹{s.netPayable}</div>
                <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-800 font-bold">{s.status}</span>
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

        {tab === "CONFIG" && (
          <form onSubmit={saveConfig} className="bg-white border border-slate-200 rounded-2xl p-6 max-w-xl space-y-4 text-xs">
            <h3 className="font-black text-base">Platform Fees, Taxes &amp; Commission</h3>
            <div className="grid grid-cols-2 gap-3">
              <label>Delivery Fee (₹)<input type="number" value={cfg.deliveryFee} onChange={(e) => setCfg({ ...cfg, deliveryFee: Number(e.target.value) })} className="w-full border rounded-xl px-3 py-2 mt-1" /></label>
              <label>Platform Fee (₹)<input type="number" value={cfg.platformFee} onChange={(e) => setCfg({ ...cfg, platformFee: Number(e.target.value) })} className="w-full border rounded-xl px-3 py-2 mt-1" /></label>
              <label>GST %<input type="number" value={cfg.gstPercent} onChange={(e) => setCfg({ ...cfg, gstPercent: Number(e.target.value) })} className="w-full border rounded-xl px-3 py-2 mt-1" /></label>
              <label>Default Commission %<input type="number" value={cfg.defaultCommission} onChange={(e) => setCfg({ ...cfg, defaultCommission: Number(e.target.value) })} className="w-full border rounded-xl px-3 py-2 mt-1" /></label>
              <label className="col-span-2">Rider Base Payout (₹)<input type="number" value={cfg.riderBaseEarning} onChange={(e) => setCfg({ ...cfg, riderBaseEarning: Number(e.target.value) })} className="w-full border rounded-xl px-3 py-2 mt-1" /></label>
              <label className="col-span-2">Homepage Announcement Banner<input value={cfg.bannerMessage} onChange={(e) => setCfg({ ...cfg, bannerMessage: e.target.value })} className="w-full border rounded-xl px-3 py-2 mt-1" /></label>
            </div>
            <button className="px-5 py-2.5 rounded-xl bg-[#FC8019] text-white font-bold">Save Platform Settings</button>
          </form>
        )}
      </main>
    </div>
  );
}
