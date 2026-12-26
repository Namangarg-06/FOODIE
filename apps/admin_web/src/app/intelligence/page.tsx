"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch, formatINR } from "@/lib/api";

interface BiResponse {
  financials: {
    grossOrderValueNotRevenue: number;
    foodSubtotal: number;
    deliveryRevenueCollected: number;
    platformFeeRevenueCollected: number;
    discountsApplied: number;
    processedRefunds: number;
    confirmedRiderPayouts: number;
    activeSubscriptionGrossValue: number;
    deliveredOrderCount: number;
  };
  network: {
    activeRestaurants: number;
    activeSubscriptions: number;
    configuredCities: number;
    activeCities: number;
  };
  forecast: {
    label: string;
    method: string;
    ordersLast30d: number;
    estimatedNext7dOrders: number;
    estimatedNext30dOrders: number;
    estimatedRidersNeededAtPeak: number;
  };
}

interface SearchStats {
  totalSearches: number;
  convertedSearches: number;
  conversionRatePercent: number;
  topQueries: { query: string; count: number }[];
}

interface CityItem {
  id: string;
  name: string;
  code: string;
  state: string;
  isActive: boolean;
}

interface AdminRoleItem {
  id: string;
  userId: string;
  adminRole: string;
  permissions: string[];
  city?: { name: string; code: string } | null;
}

type Tab = "bi" | "search" | "cities" | "roles" | "safety";

export default function IntelligencePage() {
  const [tab, setTab] = useState<Tab>("bi");
  const [bi, setBi] = useState<BiResponse | null>(null);
  const [searchStats, setSearchStats] = useState<SearchStats | null>(null);
  const [cities, setCities] = useState<CityItem[]>([]);
  const [roles, setRoles] = useState<AdminRoleItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [cityForm, setCityForm] = useState({
    name: "",
    code: "",
    state: "Madhya Pradesh",
    centerLat: "23.2599",
    centerLng: "77.4126",
  });

  const load = useCallback(async () => {
    try {
      setError(null);
      const [b, s, c, r] = await Promise.all([
        adminFetch<BiResponse>("/intelligence/bi"),
        adminFetch<SearchStats>("/intelligence/search/stats"),
        adminFetch<CityItem[]>("/intelligence/cities"),
        adminFetch<AdminRoleItem[]>("/intelligence/admin-roles"),
      ]);
      setBi(b);
      setSearchStats(s);
      setCities(c);
      setRoles(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load intelligence data");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AdminShell title="Business Intelligence, AI Safety & Multi-City Control">
      <div className="space-y-5">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs">
            {error}
          </div>
        )}
        {notice && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 text-xs">
            {notice}
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {(
            [
              ["bi", "BI & Forecasts"],
              ["search", "Search Analytics"],
              ["cities", "Multi-City"],
              ["roles", "Admin Hierarchy"],
              ["safety", "AI Safety & Allocation"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                tab === id ? "bg-brand text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "bi" && bi && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Metric label="GOV (NOT Revenue)" value={formatINR(bi.financials.grossOrderValueNotRevenue)} />
              <Metric label="Delivery Fee Collected" value={formatINR(bi.financials.deliveryRevenueCollected)} />
              <Metric label="Platform Fee Collected" value={formatINR(bi.financials.platformFeeRevenueCollected)} />
              <Metric label="Discounts Applied" value={formatINR(bi.financials.discountsApplied)} />
              <Metric label="Processed Refunds" value={formatINR(bi.financials.processedRefunds)} />
              <Metric label="Confirmed Rider Payouts" value={formatINR(bi.financials.confirmedRiderPayouts)} />
              <Metric label="Active Sub Gross Value" value={formatINR(bi.financials.activeSubscriptionGrossValue)} />
              <Metric label="Active Cities" value={`${bi.network.activeCities} / ${bi.network.configuredCities}`} />
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-xs space-y-1.5">
              <div className="font-bold text-amber-900">
                Demand Forecast ({bi.forecast.label})
              </div>
              <div>Method: {bi.forecast.method} • Orders Last 30d: {bi.forecast.ordersLast30d}</div>
              <div>Estimated Next 7 Days: <strong>{bi.forecast.estimatedNext7dOrders}</strong> orders</div>
              <div>Estimated Next 30 Days: <strong>{bi.forecast.estimatedNext30dOrders}</strong> orders</div>
              <div>Estimated Peak Riders Needed: <strong>{bi.forecast.estimatedRidersNeededAtPeak}</strong></div>
              <p className="text-[11px] text-amber-800 pt-1">
                Forecasts are trailing statistical estimates — never actual revenue or guaranteed demand.
              </p>
            </div>
          </div>
        )}

        {tab === "search" && searchStats && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
            <h2 className="font-bold text-sm">Smart Search Conversion</h2>
            <div className="flex gap-6">
              <div>Total Searches: <strong>{searchStats.totalSearches}</strong></div>
              <div>Converted to Order: <strong>{searchStats.convertedSearches}</strong></div>
              <div>Conversion Rate: <strong>{searchStats.conversionRatePercent}%</strong></div>
            </div>
            {searchStats.topQueries.length === 0 ? (
              <p className="text-slate-500">No search events recorded yet.</p>
            ) : (
              <div className="space-y-1.5 pt-2">
                {searchStats.topQueries.map((q) => (
                  <div key={q.query} className="flex justify-between p-2 border rounded">
                    <span>{q.query}</span>
                    <span className="font-mono">{q.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "cities" && (
          <div className="grid md:grid-cols-2 gap-5 text-xs">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await adminFetch("/intelligence/cities", {
                    method: "POST",
                    body: JSON.stringify({
                      ...cityForm,
                      centerLat: Number(cityForm.centerLat),
                      centerLng: Number(cityForm.centerLng),
                    }),
                  });
                  setCityForm({ ...cityForm, name: "", code: "" });
                  setNotice("City added as inactive pending unit-economics validation.");
                  load();
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Failed to add city");
                }
              }}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2"
            >
              <h2 className="font-bold text-sm">Add City (Starts Inactive)</h2>
              <input required placeholder="City Name (e.g., Bhopal)" className="w-full border rounded-lg p-2" value={cityForm.name} onChange={(e) => setCityForm({ ...cityForm, name: e.target.value })} />
              <input required placeholder="Code (e.g., BHOPAL)" className="w-full border rounded-lg p-2" value={cityForm.code} onChange={(e) => setCityForm({ ...cityForm, code: e.target.value })} />
              <input required placeholder="State" className="w-full border rounded-lg p-2" value={cityForm.state} onChange={(e) => setCityForm({ ...cityForm, state: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Lat" className="border rounded-lg p-2" value={cityForm.centerLat} onChange={(e) => setCityForm({ ...cityForm, centerLat: e.target.value })} />
                <input placeholder="Lng" className="border rounded-lg p-2" value={cityForm.centerLng} onChange={(e) => setCityForm({ ...cityForm, centerLng: e.target.value })} />
              </div>
              <button type="submit" className="bg-brand text-white px-4 py-2 rounded-lg font-semibold">
                Create City
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
              <h2 className="font-bold text-sm">Configured Cities ({cities.length})</h2>
              {cities.length === 0 ? (
                <p className="text-slate-500">No cities configured yet — never assume every city is profitable.</p>
              ) : (
                cities.map((c) => (
                  <div key={c.id} className="p-3 border rounded-xl flex justify-between items-center">
                    <div>
                      <div className="font-bold">{c.name}, {c.state}</div>
                      <div className="text-slate-500 font-mono">{c.code}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={c.isActive ? "ACTIVE" : "PENDING"} />
                      <button
                        onClick={async () => {
                          try {
                            await adminFetch(`/intelligence/cities/${c.id}`, {
                              method: "PATCH",
                              body: JSON.stringify({ isActive: !c.isActive }),
                            });
                            load();
                          } catch (err) {
                            setError(err instanceof Error ? err.message : "Failed to update city status");
                          }
                        }}
                        className="px-2 py-1 border rounded font-semibold"
                      >
                        {c.isActive ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "roles" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 text-xs">
            <h2 className="font-bold text-sm">Multi-Role Admin Hierarchy ({roles.length})</h2>
            <p className="text-slate-500">
              Scoped roles: SUPER_ADMIN, CITY_MANAGER, OPERATIONS_MANAGER, RESTAURANT_SUPPORT, CUSTOMER_SUPPORT, FINANCE_MANAGER, MARKETING_MANAGER.
            </p>
            {roles.map((r) => (
              <div key={r.id} className="p-3 border rounded-xl flex justify-between">
                <span><strong>{r.adminRole}</strong> • User: <span className="font-mono">{r.userId}</span></span>
                <span>{r.city ? r.city.name : "All Cities"}</span>
              </div>
            ))}
          </div>
        )}

        {tab === "safety" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 text-xs text-slate-700 space-y-2">
            <h2 className="font-bold text-sm">AI Safety, Privacy & Allocation Safeguards</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Recommendations use deterministic, explainable scoring first — zero expensive black-box LLMs.</li>
              <li>Customers can opt out of personalization via <span className="font-mono">PERSONALIZATION</span> consent record.</li>
              <li>BiteRoute never makes unsupported health or medical claims about menu items.</li>
              <li>Delivery allocation strictly excludes riders with missing or stale GPS coordinates.</li>
              <li>All forecasts carry explicit <span className="font-mono">ESTIMATE_ONLY_NOT_ACTUAL_RESULTS</span> labeling.</li>
            </ul>
          </div>
        )}
      </div>
    </AdminShell>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-xl font-extrabold mt-1">{value}</div>
    </div>
  );
}
