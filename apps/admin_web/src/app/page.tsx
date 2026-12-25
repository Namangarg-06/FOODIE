"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { adminFetch, formatINR } from "@/lib/api";

interface DashboardData {
  customersCount: number;
  restaurantsCount: number;
  deliveryPartnersCount: number;
  totalOrders: number;
  todayOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  pendingRestaurantApprovals: number;
  pendingRiderApprovals: number;
  activeSubscriptions: number;
  financials: {
    grossOrderValue: number;
    restaurantPayable: number;
    deliveryCharges: number;
    commissionEarned: number;
    platformFees: number;
    platformRevenue: number;
  };
  orderStatusDistribution: { status: string; count: number }[];
}

export default function OverviewPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<DashboardData>("/admin/dashboard")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <AdminShell title="Platform Overview">
      {error && (
        <div className="mb-4 p-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {error}
        </div>
      )}
      {!data && !error && (
        <div className="text-sm text-slate-500">Loading live metrics...</div>
      )}
      {data && (
        <div className="space-y-6">
          {/* Separated Financial Cards (Never counts GOV as Platform Revenue!) */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <MetricCard
              label="Gross Order Value (GOV)"
              value={formatINR(data.financials.grossOrderValue)}
              hint="Total delivered order value"
            />
            <MetricCard
              label="Platform Revenue"
              value={formatINR(data.financials.platformRevenue)}
              hint="Commission + platform fees only"
              highlight
            />
            <MetricCard
              label="Restaurant Payable"
              value={formatINR(data.financials.restaurantPayable)}
              hint="Net owed to partner kitchens"
            />
            <MetricCard
              label="Delivery Charges"
              value={formatINR(data.financials.deliveryCharges)}
              hint="Delivery fees collected"
            />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <MetricCard label="Customers" value={String(data.customersCount)} />
            <MetricCard label="Restaurants" value={String(data.restaurantsCount)} />
            <MetricCard label="Delivery Partners" value={String(data.deliveryPartnersCount)} />
            <MetricCard label="Active Subscriptions" value={String(data.activeSubscriptions)} />
            <MetricCard label="Today's Orders" value={String(data.todayOrders)} />
            <MetricCard label="Total Orders" value={String(data.totalOrders)} />
            <MetricCard label="Completed Orders" value={String(data.completedOrders)} />
            <MetricCard label="Cancelled Orders" value={String(data.cancelledOrders)} />
            <MetricCard
              label="Pending Restaurants"
              value={String(data.pendingRestaurantApprovals)}
              warn={data.pendingRestaurantApprovals > 0}
            />
            <MetricCard
              label="Pending Riders"
              value={String(data.pendingRiderApprovals)}
              warn={data.pendingRiderApprovals > 0}
            />
          </div>

          {/* Real Order Status Distribution Bar Chart */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="font-bold text-slate-900 mb-4">
              Order Status Distribution
            </h2>
            {data.orderStatusDistribution.length === 0 ? (
              <p className="text-sm text-slate-500">
                No orders recorded yet. Real charts populate automatically as orders come in.
              </p>
            ) : (
              <div className="space-y-3">
                {data.orderStatusDistribution.map((row) => {
                  const pct =
                    data.totalOrders > 0
                      ? Math.round((row.count / data.totalOrders) * 100)
                      : 0;
                  return (
                    <div key={row.status}>
                      <div className="flex justify-between text-xs font-medium mb-1">
                        <span>{row.status.replace(/_/g, " ")}</span>
                        <span>
                          {row.count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}

function MetricCard({
  label,
  value,
  hint,
  highlight,
  warn,
}: {
  label: string;
  value: string;
  hint?: string;
  highlight?: boolean;
  warn?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-5 border ${
        highlight
          ? "bg-brand text-white border-brand"
          : warn
            ? "bg-amber-50 border-amber-200"
            : "bg-white border-slate-200"
      }`}
    >
      <div
        className={`text-xs font-medium ${
          highlight ? "text-emerald-100" : "text-slate-500"
        }`}
      >
        {label}
      </div>
      <div className="text-2xl font-extrabold mt-1">{value}</div>
      {hint && (
        <div
          className={`text-[11px] mt-1 ${
            highlight ? "text-emerald-100" : "text-slate-400"
          }`}
        >
          {hint}
        </div>
      )}
    </div>
  );
}
