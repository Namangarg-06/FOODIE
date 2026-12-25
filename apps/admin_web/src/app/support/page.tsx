"use client";

import React, { useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch } from "@/lib/api";

interface TicketRow {
  id: string;
  ticketNumber: string;
  category: string;
  subject: string;
  status: string;
}

export default function SupportPage() {
  const [tickets, setTickets] = useState<TicketRow[]>([]);

  async function load() {
    setTickets(await adminFetch<TicketRow[]>("/admin/tickets"));
  }

  useEffect(() => {
    load();
  }, []);

  async function resolve(id: string) {
    await adminFetch(`/admin/tickets/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: "RESOLVED",
        resolutionNote: "Resolved by admin console.",
      }),
    });
    load();
  }

  return (
    <AdminShell title="Support Management">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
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
                  <button
                    onClick={() => resolve(t.id)}
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    Mark Resolved
                  </button>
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
      </div>
    </AdminShell>
  );
}
