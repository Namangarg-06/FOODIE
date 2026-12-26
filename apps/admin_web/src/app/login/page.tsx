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
    <div className="min-h-screen flex items-center justify-center bg-[#101A17] p-6">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-11 w-11 rounded-xl bg-brand text-white flex items-center justify-center font-extrabold">
            BR
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">BiteRoute Admin</h1>
            <p className="text-xs text-slate-500">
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
