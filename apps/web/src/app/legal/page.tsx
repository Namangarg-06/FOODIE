import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Legal, Privacy & Grievance Policies",
  description: "Draft policies covering Terms, Privacy (DPDP), Refunds, Subscriptions, Coupons, and Grievance Redressal.",
};

export default function LegalPage() {
  return (
    <div className="max-w-4xl mx-auto px-5 py-14 space-y-4 text-sm text-slate-700">
      <h1 className="text-3xl font-extrabold text-slate-900">Legal & Compliance</h1>
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900">
        All policies are currently draft templates in <span className="font-mono">docs/legal/</span> pending
        final review by a qualified Indian Advocate and Chartered Accountant before public launch.
      </div>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>Customer Terms of Service & Cancellation/Refund Policy</li>
        <li>Privacy Policy & Data Retention Policy (DPDP Act, 2023 / Rules, 2025)</li>
        <li>Meal Subscription Terms & Coupon/Referral Terms</li>
        <li>Grievance Redressal Policy (48h ack / 30-day resolution)</li>
        <li>Restaurant Partner, Delivery Partner & Commission/Settlement Policies</li>
      </ul>
    </div>
  );
}
