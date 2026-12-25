"use client";

import React, { useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch } from "@/lib/api";

interface RiderRow {
  id: string;
  vehicleType: string;
  approvalStatus: string;
  isOnline: boolean;
  user: { fullName: string; email: string | null; phone: string | null };
  _count: { assignments: number };
}

export default function RidersPage() {
  const [riders, setRiders] = useState<RiderRow[]>([]);

  async function load() {
    setRiders(await adminFetch<RiderRow[]>("/admin/delivery-partners"));
  }

  useEffect(() => {
    load();
  }, []);

  async function updateApproval(id: string, status: string) {
    await adminFetch(`/admin/delivery-partners/${id}/approval`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    load();
  }

  return (
    <AdminShell title="Delivery Partner Management">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">Rider</th>
              <th className="p-4">Vehicle</th>
              <th className="p-4">Trips</th>
              <th className="p-4">Online</th>
              <th className="p-4">Approval</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {riders.map((r) => (
              <tr key={r.id}>
                <td className="p-4 font-semibold">{r.user.fullName}</td>
                <td className="p-4">{r.vehicleType}</td>
                <td className="p-4">{r._count.assignments}</td>
                <td className="p-4">{r.isOnline ? "Online" : "Offline"}</td>
                <td className="p-4">
                  <StatusBadge value={r.approvalStatus} />
                </td>
                <td className="p-4 flex gap-3 text-xs font-semibold">
                  <button
                    onClick={() => updateApproval(r.id, "APPROVED")}
                    className="text-brand hover:underline"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => updateApproval(r.id, "SUSPENDED")}
                    className="text-rose-600 hover:underline"
                  >
                    Suspend
                  </button>
                </td>
              </tr>
            ))}
            {riders.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-500">
                  No delivery partners registered yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
