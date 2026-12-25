"use client";

import React, { useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch } from "@/lib/api";

interface CustomerRow {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  isActive: boolean;
  isVerified: boolean;
  _count: { orders: number; customerSubscriptions: number };
}

export default function CustomersPage() {
  const [rows, setRows] = useState<CustomerRow[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function load(q = "") {
    try {
      const qs = q ? `?search=${encodeURIComponent(q)}` : "";
      setRows(await adminFetch<CustomerRow[]>(`/admin/customers${qs}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load customers.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleStatus(c: CustomerRow) {
    await adminFetch(`/admin/users/${c.id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    load(search);
  }

  return (
    <AdminShell title="Customer Management">
      <div className="mb-4 flex gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, or phone..."
          className="w-80 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
        />
        <button
          onClick={() => load(search)}
          className="rounded-xl bg-brand text-white px-4 py-2 text-sm font-semibold"
        >
          Search
        </button>
      </div>
      {error && <p className="text-rose-600 text-sm mb-3">{error}</p>}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Contact</th>
              <th className="p-4">Orders</th>
              <th className="p-4">Status</th>
              <th className="p-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="p-4 font-semibold">{c.fullName}</td>
                <td className="p-4 text-slate-600">{c.email || c.phone || "—"}</td>
                <td className="p-4">{c._count.orders}</td>
                <td className="p-4">
                  <StatusBadge value={c.isActive ? "ACTIVE" : "SUSPENDED"} />
                </td>
                <td className="p-4">
                  <button
                    onClick={() => toggleStatus(c)}
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    {c.isActive ? "Suspend" : "Reactivate"}
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-slate-500">
                  No customers found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
