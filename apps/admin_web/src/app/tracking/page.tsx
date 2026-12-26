"use client";

import React, { useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch } from "@/lib/api";

interface ActiveDeliveryRow {
  assignmentId: string;
  orderNumber: string;
  restaurantName: string;
  orderStatus: string;
  deliveryStatus: string;
  riderName: string;
  vehicleType: string | null;
  approxLat: number | null;
  approxLng: number | null;
  lastLocationAt: string | null;
  lastLocationAgeMins?: number | null;
  isGpsStale?: boolean;
  elapsedMins: number;
  isDelayed: boolean;
}

export default function LiveTrackingAdminPage() {
  const [rows, setRows] = useState<ActiveDeliveryRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setRows(await adminFetch<ActiveDeliveryRow[]>("/tracking/admin/active"));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load active deliveries.");
    }
  }

  useEffect(() => {
    load();
    const timer = setInterval(load, 15_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <AdminShell title="Live Deliveries Monitor">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-xs text-slate-500">
          Approximate coordinates (~110m precision) are shown for privacy. Auto-refreshes every 15s.
        </p>
        <button
          onClick={load}
          className="rounded-xl bg-brand text-white px-4 py-1.5 text-xs font-semibold"
        >
          Refresh Now
        </button>
      </div>
      {error && <p className="text-rose-600 text-sm mb-3">{error}</p>}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">Order #</th>
              <th className="p-4">Restaurant</th>
              <th className="p-4">Rider</th>
              <th className="p-4">Status</th>
              <th className="p-4">Approx Location</th>
              <th className="p-4">Elapsed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.assignmentId} className={r.isDelayed ? "bg-rose-50/50" : ""}>
                <td className="p-4 font-semibold">{r.orderNumber}</td>
                <td className="p-4">{r.restaurantName}</td>
                <td className="p-4">
                  {r.riderName}
                  {r.vehicleType ? ` (${r.vehicleType})` : ""}
                </td>
                <td className="p-4">
                  <StatusBadge value={r.deliveryStatus} />
                </td>
                <td className="p-4 font-mono text-xs">
                  {r.approxLat !== null && r.approxLng !== null
                    ? `${r.approxLat}, ${r.approxLng}`
                    : "Awaiting GPS"}
                  {r.lastLocationAgeMins !== null && r.lastLocationAgeMins !== undefined && (
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Updated {r.lastLocationAgeMins}m ago
                    </div>
                  )}
                  {r.isGpsStale && (
                    <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                      STALE GPS
                    </span>
                  )}
                </td>
                <td className="p-4">
                  {r.elapsedMins} min{" "}
                  {r.isDelayed && (
                    <span className="ml-1 text-[11px] font-bold text-rose-600">
                      DELAYED
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-500">
                  No active deliveries right now.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
