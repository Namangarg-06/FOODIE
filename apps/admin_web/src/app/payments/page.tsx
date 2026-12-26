"use client";

import React, { useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch, formatINR } from "@/lib/api";

interface PaymentRow {
  id: string;
  provider: string;
  providerOrderId: string;
  providerPaymentId: string | null;
  amount: string;
  status: string;
  method: string | null;
  signatureVerified: boolean;
  createdAt: string;
}

export default function PaymentsPage() {
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    try {
      setRows(await adminFetch<PaymentRow[]>("/admin/payments"));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to load payments.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function initiateRefund(payment: PaymentRow) {
    const amountInput = window.prompt(
      `Refund amount in INR (leave blank for remaining full balance up to ₹${payment.amount}):`,
    );
    if (amountInput === null) return;
    const reason = window.prompt("Enter refund reason (min 4 characters):");
    if (!reason || reason.trim().length < 4) return;
    try {
      const parsedAmount = amountInput.trim() ? Number(amountInput.trim()) : undefined;
      await adminFetch(`/payments/${payment.id}/refund`, {
        method: "POST",
        body: JSON.stringify({
          reason: reason.trim(),
          ...(parsedAmount && !Number.isNaN(parsedAmount) ? { amount: parsedAmount } : {}),
        }),
      });
      setMessage(
        "Refund initiated via Razorpay. Final settlement timing depends on the customer's bank/UPI provider.",
      );
      load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Refund failed.");
    }
  }

  function exportCsv(data: PaymentRow[]) {
    const header = ["ProviderOrderId", "PaymentId", "Provider", "AmountINR", "Method", "HMACVerified", "Status", "CreatedAt"];
    const lines = data.map((p) => [
      p.providerOrderId,
      p.providerPaymentId || "",
      p.provider,
      p.amount,
      p.method || "",
      String(p.signatureVerified),
      p.status,
      p.createdAt,
    ]);
    const csv = [header.join(","), ...lines.map((l) => l.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `biteroute-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filtered = rows.filter(
    (p) =>
      p.providerOrderId.toLowerCase().includes(search.toLowerCase()) ||
      (p.providerPaymentId || "").toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <AdminShell title="Payment Transactions & Refunds">
      <div className="mb-4 flex flex-wrap gap-3 items-center justify-between">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search Razorpay order/payment ID..."
          className="w-80 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
        />
        <div className="flex items-center gap-3">
          <button
            onClick={() => exportCsv(filtered)}
            disabled={filtered.length === 0}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
          >
            Export CSV ({filtered.length})
          </button>
          <div className="text-xs text-slate-500">
            Secret keys remain strictly on the NestJS backend.
          </div>
        </div>
      </div>

      {message && (
        <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          {message}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">Order ID</th>
              <th className="p-4">Provider</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Method</th>
              <th className="p-4">HMAC Verified</th>
              <th className="p-4">Status</th>
              <th className="p-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="p-4 font-mono text-xs">{p.providerOrderId}</td>
                <td className="p-4">{p.provider}</td>
                <td className="p-4 font-semibold">{formatINR(p.amount)}</td>
                <td className="p-4 uppercase text-xs">{p.method || "—"}</td>
                <td className="p-4">{p.signatureVerified ? "Yes" : "No"}</td>
                <td className="p-4">
                  <StatusBadge value={p.status} />
                </td>
                <td className="p-4">
                  {p.provider === "RAZORPAY" && p.status === "CAPTURED" ? (
                    <button
                      onClick={() => initiateRefund(p)}
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Initiate Refund
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-500">
                  No payment transactions found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
