import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How BiteRoute Works",
  description: "Simple steps to order fresh food or manage a flexible weekly/monthly tiffin plan on BiteRoute.",
};

export default function HowItWorksPage() {
  return (
    <div className="max-w-4xl mx-auto px-5 py-14 space-y-6">
      <h1 className="text-3xl font-extrabold">How BiteRoute Works</h1>
      <ol className="space-y-4 text-sm text-slate-700">
        <li className="border rounded-2xl p-4"><strong>1. Pick Your Supported Zone:</strong> Browse verified restaurants, cafes, cloud kitchens, and tiffin providers active near you.</li>
        <li className="border rounded-2xl p-4"><strong>2. Order On-Demand or Subscribe:</strong> Checkout transparently via Razorpay (UPI, cards, net banking) or choose a weekly/monthly meal plan.</li>
        <li className="border rounded-2xl p-4"><strong>3. Track Live & Receive With OTP:</strong> Follow verified delivery progress and confirm receipt securely using your Delivery OTP.</li>
      </ol>
    </div>
  );
}
