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

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingRow[]>([]);
  const [logs, setLogs] = useState<AuditRow[]>([]);

  useEffect(() => {
    Promise.all([
      adminFetch<SettingRow[]>("/admin/settings"),
      adminFetch<AuditRow[]>("/admin/audit-logs"),
    ]).then(([s, l]) => {
      setSettings(s);
      setLogs(l);
    });
  }, []);

  return (
    <AdminShell title="Platform Settings & Audit Logs">
      <div className="space-y-6">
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
          <h2 className="p-4 font-bold border-b border-slate-100">
            Immutable Admin Audit Log
          </h2>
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
