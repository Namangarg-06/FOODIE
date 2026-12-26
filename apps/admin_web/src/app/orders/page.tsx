"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch, formatINR } from "@/lib/api";

interface OrderRow {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: string;
  customer: { fullName: string };
  restaurant: { name: string };
  payment: { status: string } | null;
}

const ORDER_STATUSES = [
  "ALL",
  "PENDING_PAYMENT",
  "PLACED",
  "ACCEPTED",
  "PREPARING",
  "READY_FOR_PICKUP",
  "PICKED_UP",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "REJECTED",
  "FAILED_DELIVERY",
  "REFUNDED",
];

function exportOrdersCsv(rows: OrderRow[]) {
  const header = ["OrderNumber", "Customer", "Restaurant", "TotalINR", "PaymentStatus", "OrderStatus"];
  const lines = rows.map((o) => [
    o.orderNumber,
    `"${o.customer.fullName.replace(/"/g, '""')}"`,
    `"${o.restaurant.name.replace(/"/g, '""')}"`,
    o.totalAmount,
    o.payment?.status || "PENDING",
    o.status,
  ]);
  const csv = [header.join(","), ...lines.map((l) => l.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `biteroute-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<OrderRow[]>("/admin/orders")
      .then(setOrders)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load orders."),
      );
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.restaurant.name.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  return (
    <AdminShell title="Order Management">
      <div className="space-y-4">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs">
            {error}
          </div>
        )}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, or restaurant..."
            className="flex-1 min-w-[200px] border border-slate-300 rounded-xl px-3 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <button
            onClick={() => exportOrdersCsv(filtered)}
            disabled={filtered.length === 0}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
          >
            Export CSV ({filtered.length})
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-4">Order #</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Restaurant</th>
                <th className="p-4">Total</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Order Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((o) => (
                <tr key={o.id}>
                  <td className="p-4 font-semibold">{o.orderNumber}</td>
                  <td className="p-4">{o.customer.fullName}</td>
                  <td className="p-4">{o.restaurant.name}</td>
                  <td className="p-4">{formatINR(o.totalAmount)}</td>
                  <td className="p-4">
                    <StatusBadge value={o.payment?.status || "PENDING"} />
                  </td>
                  <td className="p-4">
                    <StatusBadge value={o.status} />
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-500">
                    No matching orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
