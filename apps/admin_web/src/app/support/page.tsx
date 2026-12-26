"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch } from "@/lib/api";

interface TicketRow {
  id: string;
  ticketNumber: string;
  category: string;
  subject: string;
  status: string;
}

interface ReviewReportRow {
  id: string;
  reviewId: string;
  reason: string;
  status: string;
  review?: { comment?: string | null; restaurantRating?: number; isVisible?: boolean };
}

export default function SupportPage() {
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [reports, setReports] = useState<ReviewReportRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [t, r] = await Promise.all([
        adminFetch<TicketRow[]>("/admin/tickets"),
        adminFetch<ReviewReportRow[]>("/reviews/admin/reports"),
      ]);
      setTickets(t);
      setReports(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load support data.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function resolveTicket(id: string) {
    if (!window.confirm("Mark this support ticket as RESOLVED?")) return;
    try {
      await adminFetch(`/admin/tickets/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: "RESOLVED",
          resolutionNote: "Resolved by admin console.",
        }),
      });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resolve ticket.");
    }
  }

  async function moderateReview(reviewId: string, makeVisible: boolean) {
    const action = makeVisible ? "restore" : "hide";
    if (!window.confirm(`Confirm you want to ${action} this reported review?`)) return;
    try {
      await adminFetch(`/reviews/admin/${reviewId}/moderate`, {
        method: "PATCH",
        body: JSON.stringify({
          isVisible: makeVisible,
          reason: makeVisible ? "Restored after review" : "Hidden for policy violation",
        }),
      });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Moderation failed.");
    }
  }

  return (
    <AdminShell title="Support Tickets & Review Moderation">
      <div className="space-y-6">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs">
            {error}
          </div>
        )}

        <section className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <h2 className="p-4 font-bold border-b border-slate-100">Support Tickets</h2>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-4">Ticket #</th>
                <th className="p-4">Category</th>
                <th className="p-4">Subject</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tickets.map((t) => (
                <tr key={t.id}>
                  <td className="p-4 font-semibold">{t.ticketNumber}</td>
                  <td className="p-4">{t.category}</td>
                  <td className="p-4">{t.subject}</td>
                  <td className="p-4">
                    <StatusBadge value={t.status} />
                  </td>
                  <td className="p-4">
                    {t.status !== "RESOLVED" && (
                      <button
                        onClick={() => resolveTicket(t.id)}
                        className="text-xs font-semibold text-brand hover:underline"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {tickets.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500">
                    No support tickets right now.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <h2 className="p-4 font-bold border-b border-slate-100">
            Reported Reviews Moderation ({reports.length})
          </h2>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-4">Review ID</th>
                <th className="p-4">Report Reason</th>
                <th className="p-4">Comment</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.map((r) => (
                <tr key={r.id}>
                  <td className="p-4 font-mono text-xs">{r.reviewId}</td>
                  <td className="p-4">{r.reason}</td>
                  <td className="p-4 text-xs text-slate-600">
                    {r.review?.comment || "—"}
                  </td>
                  <td className="p-4">
                    <StatusBadge value={r.review?.isVisible === false ? "SUSPENDED" : "ACTIVE"} />
                  </td>
                  <td className="p-4 space-x-2">
                    <button
                      onClick={() => moderateReview(r.reviewId, false)}
                      className="text-xs text-rose-600 font-semibold hover:underline"
                    >
                      Hide
                    </button>
                    <button
                      onClick={() => moderateReview(r.reviewId, true)}
                      className="text-xs text-brand font-semibold hover:underline"
                    >
                      Restore
                    </button>
                  </td>
                </tr>
              ))}
              {reports.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500">
                    No reported reviews pending moderation.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
    </AdminShell>
  );
}
