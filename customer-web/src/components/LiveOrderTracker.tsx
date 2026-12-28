import React, { useEffect, useState } from "react";
import { Socket } from "socket.io-client";
import { apiRequest } from "../lib/api";

const STEPS = [
  { key: "PLACED", label: "Placed", icon: "🧾" },
  { key: "ACCEPTED", label: "Accepted", icon: "✅" },
  { key: "PREPARING", label: "Cooking", icon: "🍳" },
  { key: "OUT_FOR_DELIVERY", label: "On the way", icon: "🛵" },
  { key: "DELIVERED", label: "Delivered", icon: "🎉" },
];

function statusIndex(status: string): number {
  if (status === "PENDING_PAYMENT" || status === "PLACED") return 0;
  if (status === "ACCEPTED") return 1;
  if (status === "PREPARING" || status === "READY_FOR_PICKUP" || status === "RIDER_ASSIGNED") return 2;
  if (status === "OUT_FOR_DELIVERY") return 3;
  if (status === "DELIVERED") return 4;
  return -1;
}

export function LiveOrderTracker({
  orderId,
  socket,
  onClose,
}: {
  orderId: string;
  socket: Socket | null;
  onClose: () => void;
}) {
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [riderLoc, setRiderLoc] = useState<{ lat: number; lng: number; updatedAt?: string } | null>(null);

  const loadOrder = async () => {
    try {
      const data = await apiRequest(`/orders/${orderId}`);
      setOrder(data);
      const p = data?.assignment?.partner;
      if (p?.currentLat && p?.currentLng && !riderLoc) {
        setRiderLoc({
          lat: Number(p.currentLat),
          lng: Number(p.currentLng),
          updatedAt: p.lastSeenAt,
        });
      }
    } catch (e: any) {
      setErr(e?.message || "Could not load live order details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
    if (!socket) return;
    socket.emit("order:join", orderId);

    const onStatus = (payload: any) => {
      if (payload?.orderId === orderId) loadOrder();
    };
    const onLoc = (payload: any) => {
      if (payload?.orderId === orderId && Number.isFinite(Number(payload.lat)) && Number.isFinite(Number(payload.lng))) {
        setRiderLoc({
          lat: Number(payload.lat),
          lng: Number(payload.lng),
          updatedAt: payload.updatedAt,
        });
      }
    };

    socket.on("order:status", onStatus);
    socket.on("rider:location", onLoc);
    return () => {
      socket.off("order:status", onStatus);
      socket.off("rider:location", onLoc);
    };
  }, [orderId, socket]);

  const activeIdx = order ? statusIndex(order.status) : 0;
  const mapLat = riderLoc?.lat ?? (order?.restaurant?.lat ? Number(order.restaurant.lat) : null);
  const mapLng = riderLoc?.lng ?? (order?.restaurant?.lng ? Number(order.restaurant.lng) : null);
  const hasMapCoords = mapLat !== null && mapLng !== null && Number.isFinite(mapLat) && Number.isFinite(mapLng);
  const osmUrl = hasMapCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${mapLng! - 0.012}%2C${mapLat! - 0.008}%2C${mapLng! + 0.012}%2C${mapLat! + 0.008}&layer=mapnik&marker=${mapLat}%2C${mapLng}`
    : "";

  return (
    <div className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="bg-[#18181B] text-white px-5 py-4 flex items-center justify-between sticky top-0 z-10 rounded-t-3xl">
          <div>
            <div className="text-[10px] font-black text-[#FACC15] uppercase tracking-wider">Live Order Tracking</div>
            <h3 className="font-black text-base">
              {order ? `${order.restaurant?.name} #${order.orderNumber}` : "Loading order..."}
            </h3>
          </div>
          <button onClick={onClose} className="px-3 py-1 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold">✕</button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {loading ? (
            <div className="py-12 text-center text-sm text-zinc-500">Connecting to live tracking...</div>
          ) : err ? (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-700 font-bold">{err}</div>
          ) : order ? (
            <>
              {/* Live Map (Real GPS rider marker when available, else Restaurant pin) */}
              <div className="rounded-2xl overflow-hidden border-2 border-zinc-200 bg-zinc-100 relative">
                {hasMapCoords ? (
                  <iframe
                    title="Live delivery tracking map"
                    src={osmUrl}
                    className="w-full h-52 sm:h-60 border-0"
                    loading="lazy"
                  />
                ) : (
                  <div className="h-44 flex items-center justify-center text-xs text-zinc-500 font-semibold">
                    Map coordinates unavailable for this order.
                  </div>
                )}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                  <span
                    className={`px-3 py-1 rounded-full text-[10px] font-black shadow-md ${
                      riderLoc
                        ? "bg-emerald-600 text-white"
                        : "bg-[#18181B]/90 text-[#FACC15]"
                    }`}
                  >
                    {riderLoc ? "● RIDER GPS LIVE" : "📍 RESTAURANT LOCATION (Waiting for rider GPS)"}
                  </span>
                  {hasMapCoords && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${mapLat},${mapLng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="pointer-events-auto px-2.5 py-1 rounded-full bg-white text-[#18181B] text-[10px] font-black shadow-md border border-zinc-200"
                    >
                      Open Map ↗
                    </a>
                  )}
                </div>
              </div>

              {riderLoc?.updatedAt && (
                <div className="text-[11px] text-zinc-500 text-center font-semibold">
                  Last live GPS update: {new Date(riderLoc.updatedAt).toLocaleTimeString()}
                </div>
              )}

              {/* 5-Step Progress Timeline */}
              {activeIdx >= 0 ? (
                <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
                  <div className="grid grid-cols-5 gap-1 text-center">
                    {STEPS.map((s, idx) => {
                      const done = idx <= activeIdx;
                      return (
                        <div key={s.key} className="flex flex-col items-center gap-1">
                          <div
                            className={`h-9 w-9 rounded-full flex items-center justify-center text-base border-2 transition ${
                              done
                                ? "bg-[#FACC15] border-[#18181B] shadow-sm"
                                : "bg-white border-zinc-200 opacity-50"
                            }`}
                          >
                            {s.icon}
                          </div>
                          <span className={`text-[9px] font-black leading-tight ${done ? "text-[#18181B]" : "text-zinc-400"}`}>
                            {s.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-700 text-center">
                  Order Status: {order.status}
                </div>
              )}

              {/* Rider Info + 4-Digit Delivery OTP */}
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl border border-zinc-200 p-3.5 space-y-1">
                  <div className="text-[10px] font-bold text-zinc-500 uppercase">Delivery Partner</div>
                  {order.assignment?.partner?.user ? (
                    <>
                      <div className="font-black text-sm">{order.assignment.partner.user.name}</div>
                      <a
                        href={`tel:${order.assignment.partner.user.phone}`}
                        className="inline-block px-3 py-1 mt-1 rounded-lg bg-[#18181B] text-[#FACC15] font-bold text-[11px]"
                      >
                        📞 Call Rider
                      </a>
                    </>
                  ) : (
                    <div className="font-semibold text-zinc-600">Assigning delivery partner soon...</div>
                  )}
                </div>
                <div className="rounded-2xl bg-[#18181B] text-white p-3.5 flex flex-col justify-center items-center text-center">
                  <div className="text-[10px] font-bold text-zinc-400 uppercase">Share Delivery OTP</div>
                  <div className="text-2xl font-black tracking-[0.25em] text-[#FACC15] font-mono mt-1">
                    {order.deliveryOtp}
                  </div>
                </div>
              </div>

              {/* Order Items Summary */}
              <div className="border-t border-zinc-200 pt-3 space-y-1.5 text-xs">
                <div className="font-black text-[#18181B]">Order Summary</div>
                {(order.items || []).map((it: any) => (
                  <div key={it.id} className="flex justify-between text-zinc-600">
                    <span>{it.quantity}× {it.nameSnapshot || it.itemName}</span>
                    <span className="font-bold text-[#18181B]">₹{it.lineTotal}</span>
                  </div>
                ))}
                <div className="flex justify-between font-black text-sm border-t pt-2">
                  <span>Total ({order.paymentMethod})</span>
                  <span>₹{order.totalAmount}</span>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
