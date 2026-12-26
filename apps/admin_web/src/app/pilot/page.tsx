"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch } from "@/lib/api";

type TabId =
  | "overview"
  | "mode"
  | "zones"
  | "leads"
  | "riders"
  | "alerts"
  | "economics"
  | "feedback";

interface PilotDashboard {
  generatedAt: string;
  dataSource: string;
  today: {
    orders: number;
    completed: number;
    pendingActive: number;
    cancelledOrFailed: number;
  };
  network: {
    activeRestaurants: number;
    onlineApprovedRiders: number;
    registeredCustomers: number;
    activeSubscribers: number;
    skippedMealsToday: number;
  };
  quality: {
    avgDeliveryMins: number | null;
    avgOrderValue: number;
    totalDeliveredOrders: number;
    openComplaints: number;
    pendingRefunds: number;
    openOperationalAlerts: number;
  };
  zonesSummary: {
    id: string;
    name: string;
    code: string;
    isActive: boolean;
    deliveryRadiusKm: number;
    minOrderAmount: number;
    baseDeliveryFee: number;
  }[];
  leadsByStage: { stage: string; count: number }[];
}

interface OperatingModeState {
  mode: "INTERNAL_TESTING" | "LIMITED_PILOT" | "PUBLIC_LAUNCH";
  checklist: Record<string, boolean>;
  requiredChecklistKeys: string[];
  allChecklistVerified: boolean;
  approvedAt: string | null;
  note: string | null;
}

interface DeliveryZone {
  id: string;
  name: string;
  code: string;
  city: string;
  deliveryRadiusKm: string | number;
  baseDeliveryFee: string | number;
  perKmFee: string | number;
  minOrderAmount: string | number;
  estimatedDeliveryMins: number;
  peakMultiplier: string | number;
  isActive: boolean;
}

interface RestaurantLead {
  id: string;
  businessName: string;
  category: string;
  ownerName: string;
  contactPhone: string;
  stage: string;
  proposedCommissionPercent?: string | number | null;
  fssaiVerified: boolean;
  menuCollected: boolean;
  bankVerified: boolean;
  agreementSigned: boolean;
  zone?: { id: string; name: string; code: string } | null;
}

interface OperationalAlert {
  id: string;
  orderId: string | null;
  alertType: string;
  severity: string;
  status: string;
  message: string;
  createdAt: string;
}

interface UnitEconomicsResult {
  customerPayment: number;
  restaurantPayable: number;
  platformCommission: number;
  deliveryChargeCollected: number;
  platformFeeCollected: number;
  deliveryPartnerPayout: number;
  paymentGatewayCharges: number;
  platformDiscountShare: number;
  partnerDiscountShare: number;
  refundAmount: number;
  estimatedPlatformContribution: number;
  note: string;
}

interface RiderOnboardingItem {
  deliveryPartnerId: string;
  fullName: string;
  phone: string | null;
  vehicleType: string;
  approvalStatus: string;
  onboarding: {
    agreementSigned: boolean;
    trainingCompleted: boolean;
    trainingChecklist: Record<string, boolean>;
  };
}

interface FeedbackResponse {
  trends: { category: string; count: number; avgRating: number | null }[];
  items: {
    id: string;
    category: string;
    rating: number | null;
    comment: string;
    createdAt: string;
  }[];
}

const LEAD_STAGES = [
  "LEAD_IDENTIFIED",
  "CONTACTED",
  "MEETING_SCHEDULED",
  "PROPOSAL_SHARED",
  "COMMERCIAL_DISCUSSED",
  "DOCUMENTS_COLLECTED",
  "VERIFICATION_COMPLETED",
  "AGREEMENT_SIGNED",
  "ACTIVATED",
  "DROPPED",
];

const CHECKLIST_LABELS: Record<string, string> = {
  productionBackend: "Production backend deployed & health checks green",
  paymentGatewayConfigured: "Razorpay gateway & webhook signature verified",
  restaurantApprovals: "Minimum approved restaurants ready with FSSAI",
  deliveryPartnersReady: "Approved & trained delivery partners available",
  customerAppVerified: "Customer app tested end-to-end on real device",
  orderWorkflowTested: "Order lifecycle & OTP delivery tested",
  refundWorkflowTested: "Refund & cancellation workflow verified",
  customerSupportReady: "Help & support tickets & Grievance Officer live",
  fssaiComplianceVerified: "FSSAI E-Commerce Central License & seller checks",
  legalDocsReviewed: "All draft legal policies reviewed by Advocate & CA",
  escalationContactsSet: "Emergency ops escalation contacts configured",
};

export default function PilotOperationsPage() {
  const [tab, setTab] = useState<TabId>("overview");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<PilotDashboard | null>(null);
  const [modeState, setModeState] = useState<OperatingModeState | null>(null);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [leads, setLeads] = useState<RestaurantLead[]>([]);
  const [riders, setRiders] = useState<RiderOnboardingItem[]>([]);
  const [alerts, setAlerts] = useState<OperationalAlert[]>([]);
  const [feedback, setFeedback] = useState<FeedbackResponse | null>(null);

  // Forms
  const [zoneForm, setZoneForm] = useState({
    name: "",
    code: "",
    centerLat: "22.7533",
    centerLng: "75.8937",
    deliveryRadiusKm: "3.5",
    baseDeliveryFee: "25",
    perKmFee: "8",
    minOrderAmount: "99",
    estimatedDeliveryMins: "35",
  });
  const [leadForm, setLeadForm] = useState({
    businessName: "",
    category: "RESTAURANT",
    ownerName: "",
    contactPhone: "",
    proposedCommissionPercent: "15",
  });
  const [econForm, setEconForm] = useState({
    subtotal: "250",
    deliveryChargeToCustomer: "25",
    platformFee: "5",
    taxAmount: "12.5",
    commissionPercent: "15",
    riderPayout: "35",
    gatewayFeePercent: "2",
    platformDiscountShare: "20",
    partnerDiscountShare: "0",
    refundAmount: "0",
  });
  const [econResult, setEconResult] = useState<UnitEconomicsResult | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      const [d, m, z, l, r, a, f] = await Promise.all([
        adminFetch<PilotDashboard>("/pilot/dashboard"),
        adminFetch<OperatingModeState>("/pilot/mode"),
        adminFetch<DeliveryZone[]>("/pilot/zones"),
        adminFetch<RestaurantLead[]>("/pilot/leads"),
        adminFetch<RiderOnboardingItem[]>("/pilot/riders/onboarding"),
        adminFetch<OperationalAlert[]>("/pilot/alerts"),
        adminFetch<FeedbackResponse>("/pilot/feedback"),
      ]);
      setDashboard(d);
      setModeState(m);
      setZones(z);
      setLeads(l);
      setRiders(r);
      setAlerts(a);
      setFeedback(f);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load pilot ops data");
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const handleCreateZone = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminFetch("/pilot/zones", {
        method: "POST",
        body: JSON.stringify({
          name: zoneForm.name,
          code: zoneForm.code,
          centerLat: Number(zoneForm.centerLat),
          centerLng: Number(zoneForm.centerLng),
          deliveryRadiusKm: Number(zoneForm.deliveryRadiusKm),
          baseDeliveryFee: Number(zoneForm.baseDeliveryFee),
          perKmFee: Number(zoneForm.perKmFee),
          minOrderAmount: Number(zoneForm.minOrderAmount),
          estimatedDeliveryMins: Number(zoneForm.estimatedDeliveryMins),
        }),
      });
      setZoneForm({ ...zoneForm, name: "", code: "" });
      flash("Delivery zone created (starts inactive until approved).");
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Zone creation failed");
    }
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminFetch("/pilot/leads", {
        method: "POST",
        body: JSON.stringify({
          ...leadForm,
          proposedCommissionPercent: Number(leadForm.proposedCommissionPercent),
        }),
      });
      setLeadForm({
        businessName: "",
        category: "RESTAURANT",
        ownerName: "",
        contactPhone: "",
        proposedCommissionPercent: "15",
      });
      flash("Restaurant lead added to pipeline.");
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lead creation failed");
    }
  };

  const handleCalculateEconomics = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminFetch<UnitEconomicsResult>("/pilot/unit-economics", {
        method: "POST",
        body: JSON.stringify({
          subtotal: Number(econForm.subtotal),
          deliveryChargeToCustomer: Number(econForm.deliveryChargeToCustomer),
          platformFee: Number(econForm.platformFee),
          taxAmount: Number(econForm.taxAmount),
          commissionPercent: Number(econForm.commissionPercent),
          riderPayout: Number(econForm.riderPayout),
          gatewayFeePercent: Number(econForm.gatewayFeePercent),
          platformDiscountShare: Number(econForm.platformDiscountShare),
          partnerDiscountShare: Number(econForm.partnerDiscountShare),
          refundAmount: Number(econForm.refundAmount),
        }),
      });
      setEconResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Calculation failed");
    }
  };

  const tabs: { id: TabId; label: string }[] = [
    { id: "overview", label: "Overview & KPIs" },
    { id: "mode", label: "Launch Gate" },
    { id: "zones", label: "Delivery Zones" },
    { id: "leads", label: "Restaurant Leads" },
    { id: "riders", label: "Rider Training" },
    { id: "alerts", label: "Ops Alerts" },
    { id: "economics", label: "Unit Economics" },
    { id: "feedback", label: "Pilot Feedback" },
  ];

  return (
    <AdminShell title="Indore Pilot Launch & Operations">
      <div className="space-y-5">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Controlled Pilot Mode:</strong> Operating Mode:{" "}
            <span className="font-mono font-bold">
              {modeState?.mode ?? "INTERNAL_TESTING"}
            </span>{" "}
            • All metrics reflect live PostgreSQL records only (no mock orders).
          </span>
          <span className="font-mono text-[11px] text-emerald-700">
            SOPs: docs/pilot/
          </span>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs">
            {error}
          </div>
        )}
        {notice && (
          <div className="bg-teal-50 border border-teal-200 text-teal-800 rounded-xl p-3 text-xs">
            {notice}
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                tab === t.id
                  ? "bg-brand text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "overview" && dashboard && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                ["Today Orders", dashboard.today.orders],
                ["Completed Today", dashboard.today.completed],
                ["Pending Active", dashboard.today.pendingActive],
                ["Cancelled / Failed", dashboard.today.cancelledOrFailed],
                ["Active Restaurants", dashboard.network.activeRestaurants],
                ["Online Riders", dashboard.network.onlineApprovedRiders],
                ["Customers", dashboard.network.registeredCustomers],
                ["Active Subscribers", dashboard.network.activeSubscribers],
                [
                  "Avg Delivery (min)",
                  dashboard.quality.avgDeliveryMins ?? "N/A",
                ],
                ["Avg Order Value (₹)", dashboard.quality.avgOrderValue],
                ["Open Complaints", dashboard.quality.openComplaints],
                ["Open Ops Alerts", dashboard.quality.openOperationalAlerts],
              ].map(([label, val]) => (
                <div
                  key={String(label)}
                  className="bg-white border border-slate-200 rounded-2xl p-4"
                >
                  <div className="text-xs text-slate-500">{label}</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1">
                    {val}
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <h2 className="font-bold text-sm mb-3">
                Configured Delivery Zones ({dashboard.zonesSummary.length})
              </h2>
              {dashboard.zonesSummary.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No delivery zones created yet. Add recommended Indore pilot zones
                  (Vijay Nagar / Bhawarkua) in the Delivery Zones tab.
                </p>
              ) : (
                <div className="space-y-2 text-xs">
                  {dashboard.zonesSummary.map((z) => (
                    <div
                      key={z.id}
                      className="flex justify-between items-center p-2.5 border border-slate-100 rounded-lg"
                    >
                      <span>
                        <strong>{z.name}</strong> ({z.code}) • Radius{" "}
                        {z.deliveryRadiusKm} km • Base ₹{z.baseDeliveryFee} • Min ₹
                        {z.minOrderAmount}
                      </span>
                      <StatusBadge value={z.isActive ? "ACTIVE" : "PENDING"} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "mode" && modeState && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-sm">
                Operating Mode & Launch Readiness Gate
              </h2>
              <StatusBadge value={modeState.mode} />
            </div>
            <div className="space-y-2">
              {modeState.requiredChecklistKeys.map((key) => (
                <label
                  key={key}
                  className="flex items-center gap-2.5 text-sm p-2 rounded-lg hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(modeState.checklist[key])}
                    onChange={async (e) => {
                      try {
                        await adminFetch("/pilot/mode", {
                          method: "PATCH",
                          body: JSON.stringify({
                            mode: modeState.mode,
                            confirmApproval: false,
                            checklist: { [key]: e.target.checked },
                          }),
                        });
                        loadAll();
                      } catch (err) {
                        setError(
                          err instanceof Error ? err.message : "Failed to update checklist item"
                        );
                      }
                    }}
                  />
                  <span>{CHECKLIST_LABELS[key] ?? key}</span>
                </label>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
              {(
                ["INTERNAL_TESTING", "LIMITED_PILOT", "PUBLIC_LAUNCH"] as const
              ).map((m) => (
                <button
                  key={m}
                  onClick={async () => {
                    try {
                      await adminFetch("/pilot/mode", {
                        method: "PATCH",
                        body: JSON.stringify({
                          mode: m,
                          confirmApproval: true,
                          note: `Admin switched operating mode to ${m}`,
                        }),
                      });
                      flash(`Operating mode switched to ${m}.`);
                      loadAll();
                    } catch (err) {
                      setError(
                        err instanceof Error ? err.message : "Mode switch blocked"
                      );
                    }
                  }}
                  className="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 hover:bg-slate-100"
                >
                  Switch to {m.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "zones" && (
          <div className="grid md:grid-cols-2 gap-5">
            <form
              onSubmit={handleCreateZone}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs"
            >
              <h2 className="font-bold text-sm">Add Configurable Pilot Zone</h2>
              <input
                required
                placeholder="Zone Name (e.g., Vijay Nagar Core)"
                className="w-full border rounded-lg p-2"
                value={zoneForm.name}
                onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })}
              />
              <input
                required
                placeholder="Code (e.g., IDR_VIJAY_NAGAR)"
                className="w-full border rounded-lg p-2"
                value={zoneForm.code}
                onChange={(e) => setZoneForm({ ...zoneForm, code: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Lat"
                  className="border rounded-lg p-2"
                  value={zoneForm.centerLat}
                  onChange={(e) =>
                    setZoneForm({ ...zoneForm, centerLat: e.target.value })
                  }
                />
                <input
                  placeholder="Lng"
                  className="border rounded-lg p-2"
                  value={zoneForm.centerLng}
                  onChange={(e) =>
                    setZoneForm({ ...zoneForm, centerLng: e.target.value })
                  }
                />
                <input
                  placeholder="Radius (km)"
                  className="border rounded-lg p-2"
                  value={zoneForm.deliveryRadiusKm}
                  onChange={(e) =>
                    setZoneForm({ ...zoneForm, deliveryRadiusKm: e.target.value })
                  }
                />
                <input
                  placeholder="Base Fee (₹)"
                  className="border rounded-lg p-2"
                  value={zoneForm.baseDeliveryFee}
                  onChange={(e) =>
                    setZoneForm({ ...zoneForm, baseDeliveryFee: e.target.value })
                  }
                />
                <input
                  placeholder="Per Km Fee (₹)"
                  className="border rounded-lg p-2"
                  value={zoneForm.perKmFee}
                  onChange={(e) =>
                    setZoneForm({ ...zoneForm, perKmFee: e.target.value })
                  }
                />
                <input
                  placeholder="Min Order (₹)"
                  className="border rounded-lg p-2"
                  value={zoneForm.minOrderAmount}
                  onChange={(e) =>
                    setZoneForm({ ...zoneForm, minOrderAmount: e.target.value })
                  }
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-brand text-white font-semibold"
              >
                Create Zone
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
              <h2 className="font-bold text-sm">Zones ({zones.length})</h2>
              {zones.map((z) => (
                <div
                  key={z.id}
                  className="p-3 border border-slate-100 rounded-xl flex justify-between items-center text-xs"
                >
                  <div>
                    <div className="font-bold">{z.name}</div>
                    <div className="text-slate-500">
                      {z.code} • {z.deliveryRadiusKm} km • ETA{" "}
                      {z.estimatedDeliveryMins} min
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      await adminFetch(`/pilot/zones/${z.id}/toggle`, {
                        method: "PATCH",
                        body: JSON.stringify({ isActive: !z.isActive }),
                      });
                      loadAll();
                    }}
                    className="px-2.5 py-1 rounded border text-[11px] font-semibold"
                  >
                    {z.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "leads" && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateLead}
              className="bg-white border border-slate-200 rounded-2xl p-4 grid md:grid-cols-6 gap-2 text-xs"
            >
              <input
                required
                placeholder="Business Name"
                className="border rounded-lg p-2"
                value={leadForm.businessName}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, businessName: e.target.value })
                }
              />
              <select
                className="border rounded-lg p-2"
                value={leadForm.category}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, category: e.target.value })
                }
              >
                {[
                  "RESTAURANT",
                  "CAFE",
                  "MESS",
                  "TIFFIN",
                  "CLOUD_KITCHEN",
                  "HOME_KITCHEN",
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Owner Name"
                className="border rounded-lg p-2"
                value={leadForm.ownerName}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, ownerName: e.target.value })
                }
              />
              <input
                required
                placeholder="Phone"
                className="border rounded-lg p-2"
                value={leadForm.contactPhone}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, contactPhone: e.target.value })
                }
              />
              <input
                placeholder="Commission %"
                className="border rounded-lg p-2"
                value={leadForm.proposedCommissionPercent}
                onChange={(e) =>
                  setLeadForm({
                    ...leadForm,
                    proposedCommissionPercent: e.target.value,
                  })
                }
              />
              <button
                type="submit"
                className="bg-brand text-white rounded-lg font-semibold p-2"
              >
                Add Lead
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
              {leads.length === 0 ? (
                <p className="text-slate-500">
                  No leads recorded yet. Do not add fake businesses — enter real
                  prospects as your Indore outreach begins.
                </p>
              ) : (
                leads.map((l) => (
                  <div
                    key={l.id}
                    className="p-3 border border-slate-100 rounded-xl flex flex-wrap justify-between items-center gap-2"
                  >
                    <div>
                      <div className="font-bold">
                        {l.businessName} ({l.category})
                      </div>
                      <div className="text-slate-500">
                        Owner: {l.ownerName} • {l.contactPhone} • Comm:{" "}
                        {l.proposedCommissionPercent ?? "TBD"}%
                      </div>
                    </div>
                    <select
                      className="border rounded p-1"
                      value={l.stage}
                      onChange={async (e) => {
                        try {
                          await adminFetch(`/pilot/leads/${l.id}`, {
                            method: "PATCH",
                            body: JSON.stringify({ stage: e.target.value }),
                          });
                          loadAll();
                        } catch (err) {
                          setError(
                            err instanceof Error
                              ? err.message
                              : "Stage update blocked"
                          );
                        }
                      }}
                    >
                      {LEAD_STAGES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "riders" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 text-xs">
            <h2 className="font-bold text-sm mb-2">
              Delivery Partner Training & Onboarding ({riders.length})
            </h2>
            {riders.length === 0 ? (
              <p className="text-slate-500">
                No delivery partners registered yet.
              </p>
            ) : (
              riders.map((r) => (
                <div
                  key={r.deliveryPartnerId}
                  className="p-3 border border-slate-100 rounded-xl flex justify-between items-center"
                >
                  <div>
                    <div className="font-bold">
                      {r.fullName} ({r.vehicleType})
                    </div>
                    <div className="text-slate-500">
                      Status: {r.approvalStatus} • Agreement:{" "}
                      {r.onboarding.agreementSigned ? "Yes" : "No"} • Training:{" "}
                      {r.onboarding.trainingCompleted ? "Done" : "Pending"}
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      await adminFetch(
                        `/pilot/riders/onboarding/${r.deliveryPartnerId}`,
                        {
                          method: "PATCH",
                          body: JSON.stringify({
                            trainingCompleted: !r.onboarding.trainingCompleted,
                          }),
                        }
                      );
                      loadAll();
                    }}
                    className="px-2.5 py-1 rounded border font-semibold"
                  >
                    Toggle Training Done
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "alerts" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-sm">
                Operational Alerts ({alerts.length})
              </h2>
              <button
                onClick={async () => {
                  const res = await adminFetch<{ alertsCreated: number }>(
                    "/pilot/alerts/scan",
                    { method: "POST" }
                  );
                  flash(`Scan complete — ${res.alertsCreated} new alerts created.`);
                  loadAll();
                }}
                className="px-3 py-1.5 rounded-lg bg-brand text-white font-semibold"
              >
                Scan Live Orders Now
              </button>
            </div>
            {alerts.length === 0 ? (
              <p className="text-slate-500">No operational alerts.</p>
            ) : (
              alerts.map((a) => (
                <div
                  key={a.id}
                  className="p-3 border border-slate-100 rounded-xl flex justify-between items-center gap-2"
                >
                  <div>
                    <div className="font-bold">
                      {a.alertType} — {a.severity}
                    </div>
                    <div className="text-slate-600">{a.message}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge value={a.status} />
                    {a.status !== "RESOLVED" && (
                      <button
                        onClick={async () => {
                          await adminFetch(`/pilot/alerts/${a.id}`, {
                            method: "PATCH",
                            body: JSON.stringify({ status: "RESOLVED" }),
                          });
                          loadAll();
                        }}
                        className="px-2 py-1 border rounded font-semibold"
                      >
                        Resolve
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "economics" && (
          <div className="grid md:grid-cols-2 gap-5 text-xs">
            <form
              onSubmit={handleCalculateEconomics}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2"
            >
              <h2 className="font-bold text-sm">
                Order-Level Unit Economics Calculator
              </h2>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(econForm).map(([k, v]) => (
                  <label key={k} className="block">
                    <span className="text-[11px] text-slate-500">{k}</span>
                    <input
                      className="w-full border rounded-lg p-1.5"
                      value={v}
                      onChange={(e) =>
                        setEconForm({ ...econForm, [k]: e.target.value })
                      }
                    />
                  </label>
                ))}
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-brand text-white font-semibold"
              >
                Calculate Contribution
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
              <h2 className="font-bold text-sm">Breakdown Result</h2>
              {!econResult ? (
                <p className="text-slate-500">
                  Submit inputs to calculate order-level contribution. GOV is
                  never counted as platform revenue.
                </p>
              ) : (
                <div className="space-y-1.5">
                  <div>Customer Payment: ₹{econResult.customerPayment}</div>
                  <div>Restaurant Payable: ₹{econResult.restaurantPayable}</div>
                  <div>Platform Commission: ₹{econResult.platformCommission}</div>
                  <div>
                    Delivery Partner Payout: ₹{econResult.deliveryPartnerPayout}
                  </div>
                  <div>
                    Payment Gateway Fee: ₹{econResult.paymentGatewayCharges}
                  </div>
                  <div className="font-bold text-sm pt-2 border-t">
                    Estimated Platform Contribution: ₹
                    {econResult.estimatedPlatformContribution}
                  </div>
                  <p className="text-[11px] text-slate-500 pt-1">
                    {econResult.note}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "feedback" && feedback && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 text-xs">
            <h2 className="font-bold text-sm">Pilot Feedback Trends</h2>
            {feedback.trends.length === 0 ? (
              <p className="text-slate-500">No feedback submitted yet.</p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {feedback.trends.map((t) => (
                  <div
                    key={t.category}
                    className="p-3 border border-slate-100 rounded-xl"
                  >
                    <div className="font-bold">{t.category}</div>
                    <div>Count: {t.count}</div>
                    <div>Avg Rating: {t.avgRating ?? "N/A"}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
