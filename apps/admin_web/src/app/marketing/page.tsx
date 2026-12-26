"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch, formatINR } from "@/lib/api";

interface MarketingSummary {
  totalCoupons: number;
  totalRedemptions: number;
  totalDiscountAmount: number;
  totalReferrals: number;
  rewardedReferrals: number;
  totalRewardCreditsIssued: number;
}

interface SegmentsData {
  segments: {
    newCustomersLast7d: number;
    activeCustomersLast30d: number;
    inactiveCustomersOver30d: number;
    frequentCustomers5PlusOrders: number;
    activeSubscriptionCustomers: number;
  };
}

interface GrowthAnalytics {
  funnel: {
    appDownloads: number | null;
    appDownloadsNote: string;
    qrScans: number;
    qrAttributedCompletedOrders: number;
    registrations: number;
    customersWithFirstOrder: number;
    repeatCustomers: number;
    activeCustomers30d: number;
    activeSubscribers: number;
  };
  referrals: {
    totalReferralSignups: number;
    rewardedReferrals: number;
    referralConversionPercent: number;
  };
  orders: { totalDeliveredOrders: number; avgOrderValue: number };
  campaigns: { totalCampaigns: number; activeCampaigns: number };
  disclaimer: string;
}

interface Campaign {
  id: string;
  name: string;
  objective: string;
  campaignType: string;
  targetSegment: string;
  channel: string;
  budgetInr: string | number;
  isPaid: boolean;
  status: string;
  discountCode: string | null;
  conversionsCount: number;
}

interface QrCodeItem {
  id: string;
  restaurantId: string;
  code: string;
  label: string;
  targetType: string;
  targetUrl: string;
  scanCount: number;
  orderCount: number;
}

interface ScenarioOutput {
  label: string;
  grossOrderValueNotRevenue: number;
  commissionRevenue: number;
  deliveryRevenue: number;
  totalContribution: number;
  contributionPerOrder: number;
  estimatedCacInr: number | null;
  netMonthlyProfitOrBurn: number;
  breakEvenMonthlyOrders: number | null;
}

type Tab = "analytics" | "campaigns" | "qr" | "scenarios";

export default function MarketingPage() {
  const [tab, setTab] = useState<Tab>("analytics");
  const [summary, setSummary] = useState<MarketingSummary | null>(null);
  const [segments, setSegments] = useState<SegmentsData | null>(null);
  const [analytics, setAnalytics] = useState<GrowthAnalytics | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [qrCodes, setQrCodes] = useState<QrCodeItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [campForm, setCampForm] = useState({
    name: "",
    objective: "",
    campaignType: "FIRST_ORDER",
    targetSegment: "NEW_CUSTOMERS",
    channel: "INSTAGRAM",
    startDate: "2027-01-01",
    endDate: "2027-01-31",
    budgetInr: "0",
    isPaid: false,
    discountCode: "",
  });

  const [qrForm, setQrForm] = useState({
    restaurantId: "",
    label: "",
    targetType: "DIGITAL_MENU",
    targetUrl: "https://biteroute.in/indore/vijay-nagar",
  });

  const [scenarioForm, setScenarioForm] = useState({
    monthlyOrders: "1500",
    avgOrderValue: "250",
    commissionPercent: "15",
    avgDeliveryRevenuePerOrder: "25",
    avgRiderCostPerOrder: "35",
    avgPromoCostPerOrder: "10",
    gatewayFeePercent: "2",
    subscriptionMonthlyNetRevenue: "15000",
    fixedMonthlyOperatingCost: "80000",
    monthlyMarketingSpend: "20000",
    assumedNewCustomers: "250",
  });
  const [scenarioResult, setScenarioResult] = useState<ScenarioOutput | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [m, s, g, c, q] = await Promise.all([
        adminFetch<MarketingSummary>("/loyalty/admin/marketing-summary"),
        adminFetch<SegmentsData>("/loyalty/admin/segments"),
        adminFetch<GrowthAnalytics>("/growth/analytics"),
        adminFetch<Campaign[]>("/growth/campaigns"),
        adminFetch<QrCodeItem[]>("/growth/qr-codes"),
      ]);
      setSummary(m);
      setSegments(s);
      setAnalytics(g);
      setCampaigns(c);
      setQrCodes(q);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load marketing data");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  return (
    <AdminShell title="Marketing, Campaigns, QR & Growth Analytics">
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
              ["analytics", "Funnel & Segments"],
              ["campaigns", "Campaigns"],
              ["qr", "Restaurant QR Codes"],
              ["scenarios", "Growth Scenarios"],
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

        {tab === "analytics" && summary && segments && analytics && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card
                label="App Downloads"
                value={analytics.funnel.appDownloads === null ? "External" : String(analytics.funnel.appDownloads)}
                note={analytics.funnel.appDownloadsNote}
              />
              <Card label="QR Scans" value={String(analytics.funnel.qrScans)} note="Tracked separately from orders" />
              <Card label="Registrations" value={String(analytics.funnel.registrations)} />
              <Card label="First-Order Customers" value={String(analytics.funnel.customersWithFirstOrder)} />
              <Card label="Repeat Customers (2+)" value={String(analytics.funnel.repeatCustomers)} />
              <Card label="Active Subscribers" value={String(analytics.funnel.activeSubscribers)} />
              <Card label="QR-Attributed Orders" value={String(analytics.funnel.qrAttributedCompletedOrders)} />
              <Card label="Avg Order Value" value={formatINR(analytics.orders.avgOrderValue)} />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <Card label="Coupons Created" value={String(summary.totalCoupons)} />
              <Card label="Coupon Redemptions" value={String(summary.totalRedemptions)} />
              <Card label="Discounts Applied" value={formatINR(summary.totalDiscountAmount)} />
              <Card label="Referral Signups" value={String(summary.totalReferrals)} />
              <Card
                label="Rewarded Referrals"
                value={`${summary.rewardedReferrals} (${analytics.referrals.referralConversionPercent}%)`}
              />
              <Card
                label="Reward Credits Issued"
                value={formatINR(summary.totalRewardCreditsIssued)}
                note="Non-cashable promotional credits"
              />
            </div>

            <section className="bg-white border border-slate-200 rounded-2xl p-6">
              <h2 className="font-bold text-slate-900 mb-4">
                Live Database Customer Segments
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <Card label="New (7d)" value={String(segments.segments.newCustomersLast7d)} />
                <Card label="Active (30d)" value={String(segments.segments.activeCustomersLast30d)} />
                <Card label="Inactive (30d+)" value={String(segments.segments.inactiveCustomersOver30d)} />
                <Card label="Frequent (5+ Orders)" value={String(segments.segments.frequentCustomers5PlusOrders)} />
                <Card label="Subscribers" value={String(segments.segments.activeSubscriptionCustomers)} />
              </div>
              <p className="text-[11px] text-slate-500 mt-4">{analytics.disclaimer}</p>
            </section>
          </div>
        )}

        {tab === "campaigns" && (
          <div className="space-y-4 text-xs">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await adminFetch("/growth/campaigns", {
                    method: "POST",
                    body: JSON.stringify({
                      ...campForm,
                      budgetInr: Number(campForm.budgetInr),
                      discountCode: campForm.discountCode || undefined,
                    }),
                  });
                  setCampForm({ ...campForm, name: "", objective: "", discountCode: "" });
                  flash("Campaign created (paid campaigns await explicit admin approval).");
                  load();
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Failed to create campaign");
                }
              }}
              className="bg-white border border-slate-200 rounded-2xl p-4 grid md:grid-cols-4 gap-2"
            >
              <input
                required
                placeholder="Campaign Name"
                className="border rounded-lg p-2"
                value={campForm.name}
                onChange={(e) => setCampForm({ ...campForm, name: e.target.value })}
              />
              <input
                required
                placeholder="Objective"
                className="border rounded-lg p-2"
                value={campForm.objective}
                onChange={(e) => setCampForm({ ...campForm, objective: e.target.value })}
              />
              <select
                className="border rounded-lg p-2"
                value={campForm.campaignType}
                onChange={(e) => setCampForm({ ...campForm, campaignType: e.target.value })}
              >
                {["FIRST_ORDER", "REFERRAL", "REPEAT_ORDER", "SUBSCRIPTION", "FESTIVAL", "RESTAURANT_PROMO", "WIN_BACK"].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <input
                placeholder="Budget (INR)"
                className="border rounded-lg p-2"
                value={campForm.budgetInr}
                onChange={(e) => setCampForm({ ...campForm, budgetInr: e.target.value })}
              />
              <label className="flex items-center gap-2 p-2">
                <input
                  type="checkbox"
                  checked={campForm.isPaid}
                  onChange={(e) => setCampForm({ ...campForm, isPaid: e.target.checked })}
                />
                <span>Paid Campaign (Approval Required)</span>
              </label>
              <input
                placeholder="Discount Code (optional)"
                className="border rounded-lg p-2"
                value={campForm.discountCode}
                onChange={(e) => setCampForm({ ...campForm, discountCode: e.target.value })}
              />
              <button type="submit" className="bg-brand text-white rounded-lg font-semibold p-2">
                Create Campaign
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
              {campaigns.length === 0 ? (
                <p className="text-slate-500">No campaigns created yet.</p>
              ) : (
                campaigns.map((c) => (
                  <div key={c.id} className="p-3 border border-slate-100 rounded-xl flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <div className="font-bold">{c.name} ({c.campaignType})</div>
                      <div className="text-slate-500">
                        {c.channel} • Segment: {c.targetSegment} • Budget: {formatINR(Number(c.budgetInr))} • Conversions: {c.conversionsCount}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={c.status} />
                      {c.status !== "ACTIVE" && (
                        <button
                          onClick={async () => {
                            try {
                              await adminFetch(`/growth/campaigns/${c.id}/status`, {
                                method: "PATCH",
                                body: JSON.stringify({ status: "ACTIVE", confirmApproval: true }),
                              });
                              flash("Campaign approved and activated.");
                              load();
                            } catch (err) {
                              setError(err instanceof Error ? err.message : "Failed to activate campaign");
                            }
                          }}
                          className="px-2.5 py-1 border rounded font-semibold"
                        >
                          Approve & Activate
                        </button>
                      )}
                      {c.status === "ACTIVE" && (
                        <button
                          onClick={async () => {
                            try {
                              await adminFetch(`/growth/campaigns/${c.id}/status`, {
                                method: "PATCH",
                                body: JSON.stringify({ status: "PAUSED" }),
                              });
                              load();
                            } catch (err) {
                              setError(err instanceof Error ? err.message : "Failed to pause campaign");
                            }
                          }}
                          className="px-2.5 py-1 border rounded font-semibold"
                        >
                          Pause
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "qr" && (
          <div className="space-y-4 text-xs">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await adminFetch("/growth/qr-codes", {
                    method: "POST",
                    body: JSON.stringify(qrForm),
                  });
                  setQrForm({ ...qrForm, restaurantId: "", label: "" });
                  flash("QR tracking code created.");
                  load();
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Failed to create QR code");
                }
              }}
              className="bg-white border border-slate-200 rounded-2xl p-4 grid md:grid-cols-5 gap-2"
            >
              <input
                required
                placeholder="Restaurant UUID"
                className="border rounded-lg p-2"
                value={qrForm.restaurantId}
                onChange={(e) => setQrForm({ ...qrForm, restaurantId: e.target.value })}
              />
              <input
                required
                placeholder="Label (e.g., Table Tent)"
                className="border rounded-lg p-2"
                value={qrForm.label}
                onChange={(e) => setQrForm({ ...qrForm, label: e.target.value })}
              />
              <select
                className="border rounded-lg p-2"
                value={qrForm.targetType}
                onChange={(e) => setQrForm({ ...qrForm, targetType: e.target.value })}
              >
                {["RESTAURANT_PAGE", "DIGITAL_MENU", "ORDERING_PAGE", "SUBSCRIPTION_PLANS", "OFFER"].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <input
                required
                placeholder="Target URL"
                className="border rounded-lg p-2"
                value={qrForm.targetUrl}
                onChange={(e) => setQrForm({ ...qrForm, targetUrl: e.target.value })}
              />
              <button type="submit" className="bg-brand text-white rounded-lg font-semibold p-2">
                Generate QR Code
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
              {qrCodes.length === 0 ? (
                <p className="text-slate-500">No QR codes yet. Scans and completed orders are strictly separated.</p>
              ) : (
                qrCodes.map((q) => (
                  <div key={q.id} className="p-3 border border-slate-100 rounded-xl flex justify-between items-center">
                    <div>
                      <div className="font-bold">{q.label} — <span className="font-mono">{q.code}</span></div>
                      <div className="text-slate-500">{q.targetType} • {q.targetUrl}</div>
                    </div>
                    <div className="text-right font-mono">
                      <div>Scans: <strong>{q.scanCount}</strong></div>
                      <div className="text-emerald-700">Orders: <strong>{q.orderCount}</strong></div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "scenarios" && (
          <div className="grid md:grid-cols-2 gap-5 text-xs">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await adminFetch<ScenarioOutput>("/growth/scenarios", {
                  method: "POST",
                  body: JSON.stringify(
                    Object.fromEntries(Object.entries(scenarioForm).map(([k, v]) => [k, Number(v)])),
                  ),
                });
                setScenarioResult(res);
              }}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2"
            >
              <h2 className="font-bold text-sm">Growth Scenario Model (Assumptions Only)</h2>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(scenarioForm).map(([k, v]) => (
                  <label key={k}>
                    <span className="text-[11px] text-slate-500">{k}</span>
                    <input
                      className="w-full border rounded-lg p-1.5"
                      value={v}
                      onChange={(e) => setScenarioForm({ ...scenarioForm, [k]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
              <button type="submit" className="bg-brand text-white px-4 py-2 rounded-lg font-semibold">
                Calculate Scenario
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
              <h2 className="font-bold text-sm">Output</h2>
              {!scenarioResult ? (
                <p className="text-slate-500">Enter assumptions to test Conservative / Moderate / Aggressive growth cases.</p>
              ) : (
                <>
                  <div className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                    {scenarioResult.label}
                  </div>
                  <div>GOV (NOT Revenue): {formatINR(scenarioResult.grossOrderValueNotRevenue)}</div>
                  <div>Commission Revenue: {formatINR(scenarioResult.commissionRevenue)}</div>
                  <div>Delivery Revenue: {formatINR(scenarioResult.deliveryRevenue)}</div>
                  <div>Total Contribution: {formatINR(scenarioResult.totalContribution)}</div>
                  <div>Contribution / Order: {formatINR(scenarioResult.contributionPerOrder)}</div>
                  <div>Estimated CAC: {scenarioResult.estimatedCacInr !== null ? formatINR(scenarioResult.estimatedCacInr) : "N/A"}</div>
                  <div className="font-bold pt-2 border-t">
                    Net Monthly Profit / (Burn): {formatINR(scenarioResult.netMonthlyProfitOrBurn)}
                  </div>
                  <div>Break-Even Monthly Orders: {scenarioResult.breakEvenMonthlyOrders ?? "Unreachable at negative contribution"}</div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}

function Card({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-2xl font-extrabold mt-1">{value}</div>
      {note && <div className="text-[11px] text-amber-600 mt-1">{note}</div>}
    </div>
  );
}
