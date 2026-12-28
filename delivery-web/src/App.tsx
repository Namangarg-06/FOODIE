import React, { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { apiRequest, clearTokens, getAccessToken, setTokens, SOCKET_URL } from "./lib/api";

type Tab = "HOME" | "EARNINGS";

export default function App() {
  const [token, setToken] = useState<string | null>(getAccessToken());
  const [tab, setTab] = useState<Tab>("HOME");

  const [email, setEmail] = useState("rider@dinefast.in");
  const [password, setPassword] = useState("Rider@123");
  const [authErr, setAuthErr] = useState("");
  const [busy, setBusy] = useState(false);

  const [profile, setProfile] = useState<any>(null);
  const [active, setActive] = useState<any>(null);
  const [offers, setOffers] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<any>(null);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [otp, setOtp] = useState("");
  const [trackingLive, setTrackingLive] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number; updatedAt: string } | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const stopLiveGps = () => {
    if (watchIdRef.current !== null && "geolocation" in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setTrackingLive(false);
  };

  const emitGps = (orderId: string, lat: number, lng: number) => {
    socketRef.current?.emit("rider:location", { orderId, lat, lng });
    setCoords({ lat, lng, updatedAt: new Date().toLocaleTimeString() });
  };

  const startLiveGps = (orderId: string) => {
    if (!("geolocation" in navigator)) {
      setErrorMsg("GPS is not supported on this browser.");
      return;
    }
    stopLiveGps();
    setErrorMsg("");
    setNotice("Starting live GPS tracking...");
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setTrackingLive(true);
        emitGps(orderId, pos.coords.latitude, pos.coords.longitude);
        setNotice("Live GPS ON — customer can track you live on the map!");
      },
      (err) => {
        setTrackingLive(false);
        setErrorMsg(
          err.code === 1
            ? "Location permission denied. Allow GPS in your phone browser settings."
            : "Could not read GPS signal. Turn ON Location Services and retry.",
        );
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );
  };

  const loadAll = async () => {
    try {
      setErrorMsg("");
      const [p, a, o, e] = await Promise.all([
        apiRequest("/delivery/me"),
        apiRequest("/delivery/active"),
        apiRequest("/delivery/offers"),
        apiRequest("/delivery/earnings"),
      ]);
      setProfile(p);
      setActive(a);
      setOffers(o || []);
      setEarnings(e);
      if (!a && watchIdRef.current !== null) {
        stopLiveGps();
      }
    } catch (err: any) {
      const msg = String(err?.message || "");
      if (msg.toLowerCase().includes("token") || msg.toLowerCase().includes("unauthorized") || err?.status === 401) {
        clearTokens();
        stopLiveGps();
        setToken(null);
        setAuthErr("Session expired — please sign in again.");
        return;
      }
      setErrorMsg(msg || "Could not load rider data.");
    }
  };

  useEffect(() => {
    if (!token) return;
    loadAll();
    const socket = io(SOCKET_URL, { auth: { token }, transports: ["websocket", "polling"] });
    socketRef.current = socket;
    socket.on("order:status", () => loadAll());
    const timer = window.setInterval(() => loadAll(), 15000);
    return () => {
      window.clearInterval(timer);
      stopLiveGps();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr("");
    setBusy(true);
    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!["DELIVERY_PARTNER", "ADMIN"].includes(data.user?.role)) {
        throw new Error("Please sign in with a Delivery Partner account.");
      }
      setTokens(data.accessToken, data.refreshToken);
      setToken(data.accessToken);
    } catch (err: any) {
      setAuthErr(err?.message || "Login failed. Use rider@dinefast.in / Rider@123");
    } finally {
      setBusy(false);
    }
  };

  const toggleOnline = async () => {
    const next = !(profile?.isOnline === true);
    await apiRequest("/delivery/me", { method: "PATCH", body: JSON.stringify({ isOnline: next }) });
    await loadAll();
  };

  const acceptOffer = async (orderId: string) => {
    setBusy(true);
    setErrorMsg("");
    try {
      await apiRequest(`/delivery/offers/${orderId}/accept`, { method: "POST" });
      await loadAll();
      startLiveGps(orderId);
    } catch (err: any) {
      setErrorMsg(err?.message || "Could not accept offer.");
    } finally {
      setBusy(false);
    }
  };

  const submitOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    if (otp.trim().length !== 4) {
      setErrorMsg("Enter the valid 4-digit OTP.");
      return;
    }
    setBusy(true);
    setErrorMsg("");
    try {
      const isPickup = active.status === "ASSIGNED";
      const path = isPickup
        ? `/delivery/orders/${active.order.id}/pickup`
        : `/delivery/orders/${active.order.id}/deliver`;
      await apiRequest(path, { method: "POST", body: JSON.stringify({ otp: otp.trim() }) });
      setOtp("");
      if (!isPickup) stopLiveGps();
      setNotice(isPickup ? "Pickup verified! Head to customer location." : "Order delivered! Payout added to earnings.");
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message || "Invalid OTP.");
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    stopLiveGps();
    clearTokens();
    setToken(null);
  };

  if (!token) {
    return (
      <div className="min-h-[100dvh] bg-[#18181B] flex items-center justify-center p-5 safe-pt safe-pb">
        <form onSubmit={handleLogin} className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4">
          <div className="text-center space-y-1">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-[#18181B] flex items-center justify-center text-3xl shadow-md">
              🛵
            </div>
            <h1 className="text-2xl font-black text-[#18181B] pt-1">
              DINE <span className="bg-[#FACC15] px-2 py-0.5 rounded-lg">FAST</span>
            </h1>
            <p className="text-xs font-bold text-zinc-500">Delivery Partner App • India</p>
          </div>
          {authErr && <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-700">{authErr}</div>}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Rider Email"
            className="w-full border border-zinc-300 rounded-xl px-4 py-3 text-sm font-semibold"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full border border-zinc-300 rounded-xl px-4 py-3 text-sm font-semibold"
          />
          <button
            disabled={busy}
            className="w-full py-3 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#18181B] font-black text-sm min-h-[46px]"
          >
            {busy ? "Signing in..." : "Sign In as Rider"}
          </button>
          <p className="text-[11px] text-center text-zinc-400 font-semibold">Demo Rider: rider@dinefast.in / Rider@123</p>
        </form>
      </div>
    );
  }

  const online = profile?.isOnline === true;
  const order = active?.order;
  const isPickup = active?.status === "ASSIGNED";
  const rest = order?.restaurant;
  const addr = order?.address;
  const destLat = isPickup ? rest?.lat : addr?.lat;
  const destLng = isPickup ? rest?.lng : addr?.lng;
  const destQuery = isPickup
    ? `${rest?.name || ""} ${rest?.area || ""}`
    : `${addr?.addressLine || ""} ${addr?.area || ""}`;
  const mapsUrl =
    destLat && destLng
      ? `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destQuery)}`;

  const mapLat = coords?.lat ?? (destLat ? Number(destLat) : null);
  const mapLng = coords?.lng ?? (destLng ? Number(destLng) : null);
  const osmUrl =
    mapLat !== null && mapLng !== null && Number.isFinite(mapLat) && Number.isFinite(mapLng)
      ? `https://www.openstreetmap.org/export/embed.html?bbox=${mapLng - 0.01}%2C${mapLat - 0.007}%2C${mapLng + 0.01}%2C${mapLat + 0.007}&layer=mapnik&marker=${mapLat}%2C${mapLng}`
      : "";

  return (
    <div className="min-h-[100dvh] bg-zinc-100 pb-20">
      <header className="bg-[#18181B] text-white sticky top-0 z-20 safe-pt shadow-md">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="font-black text-base flex items-center gap-2">
            <span>🛵</span>
            <span>DINE <span className="text-[#FACC15]">FAST</span> Rider</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleOnline}
              className={`px-3 py-1.5 rounded-full text-[11px] font-black transition ${
                online ? "bg-emerald-500 text-white" : "bg-zinc-700 text-zinc-200"
              }`}
            >
              {online ? "● ONLINE" : "○ OFFLINE"}
            </button>
            <button onClick={loadAll} className="px-2 py-1.5 rounded-lg bg-zinc-800 text-xs">↻</button>
            <button onClick={logout} className="px-2.5 py-1.5 rounded-lg border border-zinc-600 text-[11px] font-bold">Exit</button>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto p-4 space-y-4">
        <div className="bg-[#18181B] text-white rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-[10px] font-bold text-zinc-400 uppercase">Total Earnings</div>
            <div className="text-2xl font-black text-[#FACC15]">₹{earnings?.totalEarned ?? 0}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-bold text-zinc-400 uppercase">Completed</div>
            <div className="text-lg font-black">{earnings?.totalTrips ?? 0} Trips</div>
          </div>
        </div>

        {errorMsg && <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-700">{errorMsg}</div>}
        {notice && !errorMsg && <div className="rounded-xl bg-yellow-100 border border-[#FACC15] px-3.5 py-2.5 text-xs font-bold text-[#18181B]">{notice}</div>}

        {tab === "HOME" && (
          active && order ? (
            <div className="bg-white border-2 border-[#FACC15] rounded-3xl p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-black text-zinc-500 uppercase">Active Delivery</div>
                  <div className="font-black text-base">Order #{order.orderNumber}</div>
                </div>
                <span className={`px-3 py-1 rounded-full text-[10px] font-black ${trackingLive ? "bg-emerald-600 text-white animate-pulse" : "bg-zinc-200 text-zinc-700"}`}>
                  {trackingLive ? "● GPS LIVE" : "GPS OFF"}
                </span>
              </div>

              {osmUrl && (
                <div className="rounded-2xl overflow-hidden border border-zinc-200">
                  <iframe title="Rider Live Map" src={osmUrl} className="w-full h-44 border-0" />
                </div>
              )}

              <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-3 text-xs space-y-1">
                <div className="font-black text-[#18181B]">
                  {isPickup ? "Step 1: Pick up from Restaurant" : "Step 2: Deliver to Customer"}
                </div>
                <div><strong>Pickup:</strong> {rest?.name} ({rest?.area})</div>
                {addr && <div><strong>Drop:</strong> {addr.addressLine}, {addr.area}</div>}
                <div><strong>Payment:</strong> {order.paymentMethod} • ₹{order.totalAmount}</div>
                {coords && (
                  <div className="text-[10px] font-mono text-emerald-700 pt-1">
                    Shared: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)} ({coords.updatedAt})
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-black">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="py-2.5 rounded-xl border-2 border-[#18181B] text-center text-[#18181B]"
                >
                  🧭 Navigate (Maps)
                </a>
                <button
                  onClick={() => (trackingLive ? stopLiveGps() : startLiveGps(order.id))}
                  className={`py-2.5 rounded-xl text-white ${trackingLive ? "bg-[#18181B]" : "bg-emerald-600"}`}
                >
                  {trackingLive ? "Stop GPS" : "📡 Start Live GPS"}
                </button>
              </div>

              {order.user?.phone && !isPickup && (
                <a
                  href={`tel:${order.user.phone}`}
                  className="block w-full py-2.5 rounded-xl bg-zinc-100 border border-zinc-300 text-center text-xs font-black"
                >
                  📞 Call Customer ({order.user.name || "Customer"})
                </a>
              )}

              <form onSubmit={submitOtp} className="space-y-2.5 pt-1">
                <input
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  inputMode="numeric"
                  maxLength={4}
                  placeholder={isPickup ? "Enter 4-Digit Pickup OTP" : "Enter 4-Digit Delivery OTP"}
                  className="w-full border-2 border-zinc-300 rounded-xl px-4 py-3 text-center font-mono text-lg font-black tracking-[0.4em]"
                />
                <button
                  disabled={busy}
                  className="w-full py-3 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#18181B] font-black text-sm"
                >
                  {isPickup ? "Verify Pickup OTP" : "Verify Delivery OTP & Complete"}
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-black text-base">Ready Delivery Offers ({offers.length})</h2>
                <button onClick={loadAll} className="text-xs font-bold underline">Refresh</button>
              </div>
              {offers.length === 0 ? (
                <div className="bg-white border border-dashed border-zinc-300 rounded-2xl p-8 text-center text-xs text-zinc-500 space-y-1">
                  <div className="text-3xl">🛵</div>
                  <div className="font-black text-zinc-700">No ready-for-pickup offers right now</div>
                  <div>Keep ONLINE ON — auto-refreshes every 15 seconds.</div>
                </div>
              ) : (
                offers.map((o) => (
                  <div key={o.id} className="bg-white border border-zinc-200 rounded-2xl p-4 flex items-center justify-between gap-3 shadow-sm">
                    <div className="min-w-0 text-xs space-y-0.5">
                      <div className="font-black text-sm truncate">#{o.orderNumber} — {o.restaurant?.name}</div>
                      <div className="text-zinc-500 truncate">{o.restaurant?.area} • Payout <strong className="text-[#18181B]">₹{o.riderEarning}</strong></div>
                    </div>
                    <button
                      disabled={busy}
                      onClick={() => acceptOffer(o.id)}
                      className="px-4 py-2.5 rounded-xl bg-[#FACC15] text-[#18181B] font-black text-xs shrink-0"
                    >
                      Accept
                    </button>
                  </div>
                ))
              )}
            </div>
          )
        )}

        {tab === "EARNINGS" && (
          <div className="space-y-2.5">
            <h2 className="font-black text-base">Completed Deliveries</h2>
            {((earnings?.history as any[]) || []).length === 0 ? (
              <div className="bg-white border border-dashed border-zinc-300 rounded-2xl p-8 text-center text-xs text-zinc-500">
                No completed deliveries yet.
              </div>
            ) : (
              ((earnings?.history as any[]) || []).map((h, i) => (
                <div key={h.id || i} className="bg-white border border-zinc-200 rounded-2xl p-4 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-black text-sm">#{h.order?.orderNumber}</div>
                    <div className="text-zinc-500">{h.order?.paymentMethod} • Order ₹{h.order?.totalAmount}</div>
                  </div>
                  <div className="text-base font-black text-emerald-700">+₹{h.payout}</div>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-zinc-200 safe-pb grid grid-cols-2 text-xs font-black">
        <button onClick={() => setTab("HOME")} className={`py-3 ${tab === "HOME" ? "text-[#18181B] border-t-2 border-[#FACC15]" : "text-zinc-400"}`}>
          🛵 Orders &amp; GPS
        </button>
        <button onClick={() => setTab("EARNINGS")} className={`py-3 ${tab === "EARNINGS" ? "text-[#18181B] border-t-2 border-[#FACC15]" : "text-zinc-400"}`}>
          💰 Earnings
        </button>
      </nav>
    </div>
  );
}
