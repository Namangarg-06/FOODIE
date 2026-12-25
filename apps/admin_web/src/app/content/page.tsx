"use client";

import React, { useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch } from "@/lib/api";

interface BannerRow {
  id: string;
  title: string;
  subtitle: string | null;
  isActive: boolean;
}

export default function ContentPage() {
  const [banners, setBanners] = useState<BannerRow[]>([]);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");

  async function load() {
    setBanners(await adminFetch<BannerRow[]>("/admin/banners"));
  }

  useEffect(() => {
    load();
  }, []);

  async function addBanner(e: React.FormEvent) {
    e.preventDefault();
    await adminFetch("/admin/banners", {
      method: "POST",
      body: JSON.stringify({ title, subtitle }),
    });
    setTitle("");
    setSubtitle("");
    load();
  }

  return (
    <AdminShell title="Content & Homepage Banners">
      <form
        onSubmit={addBanner}
        className="mb-6 bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap gap-3"
      >
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Banner title"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-60"
        />
        <input
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder="Subtitle"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-72"
        />
        <button className="rounded-xl bg-brand text-white px-4 py-2 text-sm font-semibold">
          Add Banner
        </button>
      </form>
      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {banners.map((b) => (
          <div key={b.id} className="p-4 flex justify-between items-center">
            <div>
              <div className="font-bold">{b.title}</div>
              <div className="text-xs text-slate-500">{b.subtitle}</div>
            </div>
            <StatusBadge value={b.isActive ? "ACTIVE" : "SUSPENDED"} />
          </div>
        ))}
        {banners.length === 0 && (
          <p className="p-6 text-center text-sm text-slate-500">
            No homepage banners created yet.
          </p>
        )}
      </div>
    </AdminShell>
  );
}
