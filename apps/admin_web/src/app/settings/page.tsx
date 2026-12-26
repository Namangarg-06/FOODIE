"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { adminFetch } from "@/lib/api";

interface SettingRow {
  key: string;
  value: unknown;
  description: string | null;
}

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

function exportAuditCsv(logs: AuditRow[]) {
  const header = ["Action", "EntityType", "EntityId", "CreatedAt"];
  const rows = logs.map((l) => [l.action, l.entityType, l.entityId, l.createdAt]);
  const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `biteroute-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingRow[]>([]);
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      adminFetch<SettingRow[]>("/admin/settings"),
      adminFetch<AuditRow[]>("/admin/audit-logs"),
    ])
      .then(([s, l]) => {
        setSettings(s);
        setLogs(l);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load settings."),
      );
  }, []);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (newPassword.length < 12) {
      setError("Admin password must be at least 12 characters long.");
      return;
    }
    try {
      await adminFetch("/users/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setNotice("Password updated successfully. Re-login on other sessions.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password change failed.");
    }
  }

  return (
    <AdminShell title="Platform Settings, Security & Audit Logs">
      <div className="space-y-6">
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

        <section className="bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="font-bold mb-3">Change Admin Password</h2>
          <form onSubmit={handleChangePassword} className="flex flex-wrap gap-3">
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-60"
            />
            <input
              type="password"
              required
              minLength={12}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 12 chars)"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-64"
            />
            <button className="rounded-xl bg-brand text-white px-4 py-2 text-sm font-semibold">
              Update Password
            </button>
          </form>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="font-bold mb-3">Platform Settings</h2>
          {settings.length === 0 ? (
            <p className="text-sm text-slate-500">
              No custom platform settings stored yet.
            </p>
          ) : (
            settings.map((s) => (
              <div key={s.key} className="py-2 border-b border-slate-100 text-sm">
                <span className="font-mono font-bold">{s.key}</span>:{" "}
                <span>{JSON.stringify(s.value)}</span>
              </div>
            ))
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <h2 className="font-bold">Immutable Admin Audit Log</h2>
            <button
              onClick={() => exportAuditCsv(logs)}
              disabled={logs.length === 0}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
            >
              Export CSV ({logs.length})
            </button>
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-4">Action</th>
                <th className="p-4">Entity</th>
                <th className="p-4">Entity ID</th>
                <th className="p-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="p-4 font-semibold">{l.action}</td>
                  <td className="p-4">{l.entityType}</td>
                  <td className="p-4 font-mono text-xs">{l.entityId}</td>
                  <td className="p-4 text-xs text-slate-500">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-slate-500">
                    Admin actions will appear here automatically.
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
