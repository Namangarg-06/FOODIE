"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { adminFetch, setAdminToken } from "@/lib/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await adminFetch<{
        user: { role: string };
        tokens: { accessToken: string; refreshToken?: string };
      }>("/auth/admin/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });
      if (data.user.role !== "ADMIN") {
        setError("Admin privileges required.");
        return;
      }
      setAdminToken(data.tokens.accessToken, data.tokens.refreshToken);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#1E3A5F] p-6">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-zinc-200">
        <div className="flex items-center gap-3 mb-6">
          <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true" className="shrink-0">
            <rect width="48" height="48" rx="12" fill="#374151" />
            <path d="M14 11C14 9.89543 14.8954 9 16 9H25.5C30.7467 9 34.5 12.2 34.5 16.8C34.5 19.7 33 21.9 30.6 23.1C33.8 24.3 36 27 36 30.8C36 35.9 31.8 39 25.8 39H16C14.8954 39 14 38.1046 14 37V11Z" fill="#FFFFFF" />
            <rect x="19" y="14" width="2" height="20" rx="1" fill="#374151" />
            <rect x="16.8" y="14" width="1.4" height="7" rx="0.7" fill="#374151" />
            <rect x="21.8" y="14" width="1.4" height="7" rx="0.7" fill="#374151" />
            <path d="M16.8 20.5C16.8 22.8 23.2 22.8 23.2 20.5" stroke="#374151" strokeWidth="1.5" />
            <rect x="25.5" y="14.5" width="4.5" height="6.2" rx="3" fill="#374151" />
            <rect x="25.5" y="26.3" width="5.5" height="7.2" rx="3.4" fill="#374151" />
          </svg>
          <div>
            <h1 className="text-xl font-bold text-zinc-900">BiteRoute Admin</h1>
            <p className="text-xs text-zinc-500">
              Authorized staff only — no public signup
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Admin Email</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              placeholder="admin@biteroute.local"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-brand hover:bg-brand-dark text-white font-semibold py-2.5 text-sm transition disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In to Console"}
          </button>
        </form>
      </div>
    </div>
  );
}
