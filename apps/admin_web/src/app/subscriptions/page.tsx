"use client";

import React, { useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch } from "@/lib/api";

interface Overview {
  providers: {
    id: string;
    name: string;
    city: string;
    approvalStatus: string;
    _count: { mealPlans: number; customerSubscriptions: number };
  }[];
  subscriptions: {
    id: string;
    subscriptionNumber: string;
    status: string;
    customer: { fullName: string };
    provider: { name: string };
    plan: { name: string; durationType: string };
  }[];
}

export default function SubscriptionsPage() {
  const [data, setData] = useState<Overview | null>(null);

  async function load() {
    setData(await adminFetch<Overview>("/admin/subscriptions"));
  }

  useEffect(() => {
    load();
  }, []);

  async function approveProvider(id: string, status: string) {
    await adminFetch(`/admin/mess-providers/${id}/approval`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    load();
  }

  return (
    <AdminShell title="Mess, Tiffin & Subscriptions">
      {!data ? (
        <p className="text-sm text-slate-500">Loading...</p>
      ) : (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <h2 className="p-4 font-bold border-b border-slate-100">
              Mess & Tiffin Providers ({data.providers.length})
            </h2>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-4">Name</th>
                  <th className="p-4">City</th>
                  <th className="p-4">Plans</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.providers.map((p) => (
                  <tr key={p.id}>
                    <td className="p-4 font-semibold">{p.name}</td>
                    <td className="p-4">{p.city}</td>
                    <td className="p-4">{p._count.mealPlans}</td>
                    <td className="p-4">
                      <StatusBadge value={p.approvalStatus} />
                    </td>
                    <td className="p-4 flex gap-3 text-xs font-semibold">
                      <button
                        onClick={() => approveProvider(p.id, "APPROVED")}
                        className="text-brand hover:underline"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => approveProvider(p.id, "SUSPENDED")}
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

          <section className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="font-bold mb-2">
              Customer Subscriptions ({data.subscriptions.length})
            </h2>
            {data.subscriptions.length === 0 ? (
              <p className="text-sm text-slate-500">No active customer subscriptions yet.</p>
            ) : (
              data.subscriptions.map((s) => (
                <div
                  key={s.id}
                  className="py-2 border-b border-slate-100 flex justify-between text-sm"
                >
                  <span>
                    {s.customer.fullName} — {s.provider.name} ({s.plan.name})
                  </span>
                  <StatusBadge value={s.status} />
                </div>
              ))
            )}
          </section>
        </div>
      )}
    </AdminShell>
  );
}
