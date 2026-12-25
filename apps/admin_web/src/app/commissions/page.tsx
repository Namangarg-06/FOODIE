"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { adminFetch, formatINR } from "@/lib/api";

interface Financials {
  grossOrderValue: number;
  restaurantPayable: number;
  deliveryCharges: number;
  commissionEarned: number;
  platformFees: number;
  platformRevenue: number;
}

export default function CommissionsPage() {
  const [fin, setFin] = useState<Financials | null>(null);

  useEffect(() => {
    adminFetch<{ financials: Financials }>("/admin/dashboard").then((d) =>
      setFin(d.financials),
    );
  }, []);

  return (
    <AdminShell title="Commission & Revenue Breakdown">
      {!fin ? (
        <p className="text-sm text-slate-500">Loading commission data...</p>
      ) : (
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800">
            <strong>Accounting Rule:</strong> Gross Order Value (GOV) is{" "}
            <strong>never</strong> counted as Platform Revenue. Platform Revenue
            equals Commission Earned + Platform Fees only.
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs text-slate-500">Gross Order Value</div>
              <div className="text-2xl font-extrabold mt-1">
                {formatINR(fin.grossOrderValue)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs text-slate-500">Restaurant Payable</div>
              <div className="text-2xl font-extrabold mt-1">
                {formatINR(fin.restaurantPayable)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs text-slate-500">Delivery Charges</div>
              <div className="text-2xl font-extrabold mt-1">
                {formatINR(fin.deliveryCharges)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs text-slate-500">Commission Earned</div>
              <div className="text-2xl font-extrabold mt-1">
                {formatINR(fin.commissionEarned)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs text-slate-500">Platform Fees</div>
              <div className="text-2xl font-extrabold mt-1">
                {formatINR(fin.platformFees)}
              </div>
            </div>
            <div className="bg-brand text-white rounded-2xl p-5">
              <div className="text-xs text-emerald-100">Total Platform Revenue</div>
              <div className="text-2xl font-extrabold mt-1">
                {formatINR(fin.platformRevenue)}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
