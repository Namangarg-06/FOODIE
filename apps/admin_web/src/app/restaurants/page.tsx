"use client";

import React, { useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch } from "@/lib/api";

interface RestaurantRow {
  id: string;
  name: string;
  restaurantType: string;
  approvalStatus: string;
  commissionPercent: string;
  partner: { businessName: string };
  _count: { orders: number; menuItems: number };
}

interface PendingPartner {
  id: string;
  businessName: string;
  approvalStatus: string;
  user: { fullName: string; email: string | null };
  documents: { id: string; docType: string; status: string }[];
}

export default function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState<RestaurantRow[]>([]);
  const [pending, setPending] = useState<PendingPartner[]>([]);

  async function load() {
    const [r, p] = await Promise.all([
      adminFetch<RestaurantRow[]>("/admin/restaurants"),
      adminFetch<PendingPartner[]>("/admin/partners/pending"),
    ]);
    setRestaurants(r);
    setPending(p);
  }

  useEffect(() => {
    load();
  }, []);

  async function setPartnerApproval(id: string, status: string) {
    await adminFetch(`/admin/partners/${id}/approval`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    load();
  }

  async function setRestaurantApproval(id: string, status: string) {
    await adminFetch(`/admin/restaurants/${id}/approval`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    load();
  }

  return (
    <AdminShell title="Restaurant & Partner Approvals">
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="font-bold mb-3">
            Pending Partner Applications ({pending.length})
          </h2>
          {pending.length === 0 ? (
            <p className="text-sm text-slate-500">No pending partner applications.</p>
          ) : (
            <div className="space-y-3">
              {pending.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold">{p.businessName}</div>
                    <div className="text-xs text-slate-500">
                      Owner: {p.user.fullName} • Docs: {p.documents.length}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPartnerApproval(p.id, "APPROVED")}
                      className="px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => setPartnerApproval(p.id, "DOCUMENTS_REQUIRED")}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-semibold"
                    >
                      Request Docs
                    </button>
                    <button
                      onClick={() => setPartnerApproval(p.id, "REJECTED")}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-4">Restaurant</th>
                <th className="p-4">Type</th>
                <th className="p-4">Commission %</th>
                <th className="p-4">Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {restaurants.map((r) => (
                <tr key={r.id}>
                  <td className="p-4 font-semibold">{r.name}</td>
                  <td className="p-4">{r.restaurantType}</td>
                  <td className="p-4">{r.commissionPercent}%</td>
                  <td className="p-4">
                    <StatusBadge value={r.approvalStatus} />
                  </td>
                  <td className="p-4 flex gap-3 text-xs font-semibold">
                    <button
                      onClick={() => setRestaurantApproval(r.id, "APPROVED")}
                      className="text-brand hover:underline"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => setRestaurantApproval(r.id, "SUSPENDED")}
                      className="text-rose-600 hover:underline"
                    >
                      Suspend
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </AdminShell>
  );
}
