"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch } from "@/lib/api";

interface BannerRow {
  id: string;
  title: string;
  subtitle: string | null;
  isActive: boolean;
}

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
}

export default function ContentPage() {
  const [banners, setBanners] = useState<BannerRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [catName, setCatName] = useState("");
  const [catSort, setCatSort] = useState("0");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [b, c] = await Promise.all([
        adminFetch<BannerRow[]>("/admin/banners"),
        adminFetch<CategoryRow[]>("/categories?includeInactive=true"),
      ]);
      setBanners(b);
      setCategories(c);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load content.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function addBanner(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminFetch("/admin/banners", {
        method: "POST",
        body: JSON.stringify({ title, subtitle }),
      });
      setTitle("");
      setSubtitle("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create banner.");
    }
  }

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminFetch("/categories", {
        method: "POST",
        body: JSON.stringify({ name: catName, sortOrder: Number(catSort) || 0 }),
      });
      setCatName("");
      setCatSort("0");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create category.");
    }
  }

  async function deactivateCategory(id: string, name: string) {
    if (!window.confirm(`Deactivate global category "${name}"?`)) return;
    try {
      await adminFetch(`/categories/${id}`, { method: "DELETE" });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to deactivate category.");
    }
  }

  return (
    <AdminShell title="Categories, Content & Banners">
      <div className="space-y-6">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs">
            {error}
          </div>
        )}

        <section className="space-y-3">
          <h2 className="font-bold text-slate-900">Global Food & Cuisine Categories</h2>
          <form
            onSubmit={addCategory}
            className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap gap-3"
          >
            <input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category name (e.g., Biryani)"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-60"
            />
            <input
              type="number"
              min={0}
              value={catSort}
              onChange={(e) => setCatSort(e.target.value)}
              placeholder="Sort Order"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-28"
            />
            <button className="rounded-xl bg-brand text-white px-4 py-2 text-sm font-semibold">
              Add Category
            </button>
          </form>
          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {categories.map((c) => (
              <div key={c.id} className="p-4 flex justify-between items-center gap-3">
                <div>
                  <div className="font-bold text-sm">{c.name}</div>
                  <div className="text-xs text-slate-500 font-mono">
                    {c.slug} • Order: {c.sortOrder}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge value={c.isActive ? "ACTIVE" : "SUSPENDED"} />
                  {c.isActive && (
                    <button
                      onClick={() => deactivateCategory(c.id, c.name)}
                      className="text-xs text-rose-600 font-semibold hover:underline"
                    >
                      Deactivate
                    </button>
                  )}
                </div>
              </div>
            ))}
            {categories.length === 0 && (
              <p className="p-5 text-center text-sm text-slate-500">
                No global categories added yet.
              </p>
            )}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-bold text-slate-900">Homepage Promotional Banners</h2>
          <form
            onSubmit={addBanner}
            className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap gap-3"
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
              <p className="p-5 text-center text-sm text-slate-500">
                No homepage banners created yet.
              </p>
            )}
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
