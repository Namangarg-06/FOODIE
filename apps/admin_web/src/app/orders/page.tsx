"use client";

import React, { useEffect, useState } from "react";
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

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);

  useEffect(() => {
    adminFetch<OrderRow[]>("/admin/orders").then(setOrders);
  }, []);

  return (
    <AdminShell title="Order Management">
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
            {orders.map((o) => (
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
            {orders.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-500">
                  No orders yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
