"use client";

import React, { useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch } from "@/lib/api";

interface PendingPartner {
  id: string;
  businessName: string;
  approvalStatus: string;
  fssaiNumber?: string | null;
  documents: { id: string; docType: string; status: string }[];
}

interface TicketRow {
  id: string;
  ticketNumber: string;
  category: string;
  status: string;
}

export default function CompliancePage() {
  const [partners, setPartners] = useState<PendingPartner[]>([]);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      adminFetch<PendingPartner[]>("/admin/partners/pending"),
      adminFetch<TicketRow[]>("/admin/tickets"),
    ])
      .then(([p, t]) => {
        setPartners(p);
        setTickets(t);
      })
      .catch((err) => {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load compliance data from backend.",
        );
      });
  }, []);

  return (
    <AdminShell title="Legal & Regulatory Compliance (India)">
      <div className="space-y-6">
        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-xs text-rose-800">
            {error}
          </div>
        )}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900">
          <strong>Important Notice:</strong> All legal templates in{" "}
          <span className="font-mono">docs/legal/</span> are drafts requiring review
          by a qualified Indian Advocate and Chartered Accountant. Never approve
          unverified food businesses or display private KYC documents publicly.
        </div>

        <section className="bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="font-bold mb-3">
            Pending Provider FSSAI & KYC Verifications ({partners.length})
          </h2>
          {partners.length === 0 ? (
            <p className="text-sm text-slate-500">
              No pending partner licenses right now.
            </p>
          ) : (
            <div className="space-y-2">
              {partners.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-xl border border-slate-100 flex justify-between items-center text-sm"
                >
                  <div>
                    <div className="font-semibold">{p.businessName}</div>
                    <div className="text-xs text-slate-500">
                      FSSAI: {p.fssaiNumber || "Not provided"} • Docs:{" "}
                      {p.documents.length}
                    </div>
                  </div>
                  <StatusBadge value={p.approvalStatus} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="font-bold mb-2">
            Key Statutory Deadlines (Verified 2026-12-26)
          </h2>
          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
            <li>
              <strong>E-Commerce Rules, 2020 (Rule 4):</strong> Acknowledge
              grievances within <strong>48 hours</strong>; resolve within{" "}
              <strong>1 month (30 days)</strong>. Open tickets: {tickets.length}.
            </li>
            <li>
              <strong>DPDP Rules, 2025 (G.S.R. 846(E)):</strong> Core compliance
              obligations (notice, consent, 72h breach reporting, data rights)
              take effect <strong>May 13, 2027</strong>.
            </li>
            <li>
              <strong>FSSAI E-Commerce FBO:</strong> Central License mandatory
              via FoSCoS regardless of turnover.
            </li>
          </ul>
        </section>
      </div>
    </AdminShell>
  );
}
