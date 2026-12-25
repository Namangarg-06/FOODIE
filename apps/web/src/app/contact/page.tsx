import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact & Support",
  description: "Reach BiteRoute customer support or our Grievance Officer in Indore, Madhya Pradesh.",
};

export default function ContactPage() {
  return (
    <div className="max-w-4xl mx-auto px-5 py-14 space-y-4 text-sm text-slate-700">
      <h1 className="text-3xl font-extrabold text-slate-900">Contact & Support</h1>
      <p>Customer Support: <span className="font-mono">[SUPPORT_EMAIL]</span> | <span className="font-mono">[SUPPORT_PHONE]</span></p>
      <p>Grievance Officer: <span className="font-mono">[GRIEVANCE_OFFICER_NAME]</span> (<span className="font-mono">[GRIEVANCE_EMAIL]</span>)</p>
      <p className="text-xs text-slate-500">
        Per Consumer Protection (E-Commerce) Rules, 2020 (Rule 4), complaints are
        acknowledged within 48 hours and resolved within 1 month (30 days).
      </p>
    </div>
  );
}
