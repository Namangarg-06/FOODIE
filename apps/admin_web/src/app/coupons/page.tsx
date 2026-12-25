"use client";

import React, { useEffect, useState } from "react";
import { AdminShell, StatusBadge } from "@/components/AdminShell";
import { adminFetch, formatINR } from "@/lib/api";

interface CouponRow {
  id: string;
  code: string;
  title: string;
  discountType: string;
  discountValue: string;
  minOrderAmount: string;
  isActive: boolean;
  _count: { usages: number };
}

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [value, setValue] = useState("10");

  async function load() {
    setCoupons(await adminFetch<CouponRow[]>("/admin/coupons"));
  }

  useEffect(() => {
    load();
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const now = new Date();
    const end = new Date(Date.now() + 30 * 86400_000);
    await adminFetch("/admin/coupons", {
      method: "POST",
      body: JSON.stringify({
        code,
        title,
        discountType: "PERCENTAGE",
        discountValue: Number(value),
        minOrderAmount: 199,
        startsAt: now.toISOString(),
        endsAt: end.toISOString(),
      }),
    });
    setCode("");
    setTitle("");
    load();
  }

  async function toggle(c: CouponRow) {
    await adminFetch(`/admin/coupons/${c.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    load();
  }

  return (
    <AdminShell title="Coupons & Promotions">
      <form
        onSubmit={create}
        className="mb-6 bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap gap-3 items-end"
      >
        <input
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="CODE (e.g. WELCOME20)"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Offer Title"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-64"
        />
        <input
          required
          type="number"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="% Off"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-24"
        />
        <button className="rounded-xl bg-brand text-white px-4 py-2 text-sm font-semibold">
          Create Coupon
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">Code</th>
              <th className="p-4">Title</th>
              <th className="p-4">Discount</th>
              <th className="p-4">Min Order</th>
              <th className="p-4">Uses</th>
              <th className="p-4">Status</th>
              <th className="p-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="p-4 font-bold">{c.code}</td>
                <td className="p-4">{c.title}</td>
                <td className="p-4">
                  {c.discountValue}
                  {c.discountType === "PERCENTAGE" ? "%" : " INR"}
                </td>
                <td className="p-4">{formatINR(c.minOrderAmount)}</td>
                <td className="p-4">{c._count.usages}</td>
                <td className="p-4">
                  <StatusBadge value={c.isActive ? "ACTIVE" : "SUSPENDED"} />
                </td>
                <td className="p-4">
                  <button
                    onClick={() => toggle(c)}
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    {c.isActive ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
