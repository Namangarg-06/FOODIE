"use client";

import React, { useState } from "react";
import Link from "next/link";

type DeliveryStage = "OFFER" | "HEADING_PICKUP" | "PICKED_UP" | "DELIVERED" | "REJECTED";

export default function RiderPortalPage() {
  const [online, setOnline] = useState(true);
  const [stage, setStage] = useState<DeliveryStage>("OFFER");
  const [otpInput, setOtpInput] = useState("");
  const [otpMsg, setOtpMsg] = useState<string | null>(null);

  const DEMO_PICKUP_OTP = "4821";
  const DEMO_DELIVERY_OTP = "9354";

  const handlePickup = () => {
    if (otpInput.trim() !== DEMO_PICKUP_OTP) {
      setOtpMsg(`Demo Pickup OTP is ${DEMO_PICKUP_OTP} (real OTPs come securely from NestJS API).`);
      return;
    }
    setOtpMsg(null);
    setOtpInput("");
    setStage("PICKED_UP");
  };

  const handleDeliver = () => {
    if (otpInput.trim() !== DEMO_DELIVERY_OTP) {
      setOtpMsg(`Demo Delivery OTP is ${DEMO_DELIVERY_OTP} (real OTPs come securely from customer).`);
      return;
    }
    setOtpMsg(null);
    setOtpInput("");
    setStage("DELIVERED");
  };

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-5 py-6 space-y-6">
      {/* Header */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl md:text-2xl font-extrabold text-zinc-900">
              Delivery Partner (Rider) Portal
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600 text-[11px] font-semibold border border-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-zinc-400" />
              Sample Preview
            </span>
          </div>
          <p className="text-xs text-zinc-500">
            Browser preview of <code className="font-mono">apps/delivery_app</code> — test Pickup/Delivery OTP &amp; online toggle.
          </p>
        </div>
        <button
          onClick={() => setOnline((v) => !v)}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition self-start ${
            online
              ? "bg-zinc-900 text-white border-zinc-900"
              : "bg-zinc-100 text-zinc-600 border-zinc-300"
          }`}
        >
          {online ? "● You Are ONLINE" : "○ You Are OFFLINE"}
        </button>
      </div>

      {!online ? (
        <div className="bg-white border border-dashed border-zinc-300 rounded-2xl p-10 text-center space-y-2">
          <div className="text-3xl">🛵</div>
          <div className="font-bold text-zinc-900">You are currently offline</div>
          <p className="text-xs text-zinc-500">
            Toggle ONLINE above to receive delivery offers (real assignments require Admin KYC approval).
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5 items-start">
          {/* Active Delivery Card */}
          <div className="bg-white border border-zinc-200 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-900">
                {stage === "OFFER"
                  ? "New Delivery Request"
                  : stage === "HEADING_PICKUP"
                    ? "Step 1: Pickup at Restaurant"
                    : stage === "PICKED_UP"
                      ? "Step 2: Deliver to Customer"
                      : stage === "DELIVERED"
                        ? "Delivery Completed"
                        : "Request Rejected"}
              </span>
              <span className="px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-[10px] font-bold text-zinc-700">
                #BR-DEMO-101
              </span>
            </div>

            <div className="space-y-2 text-xs text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-2xl p-3.5">
              <div>
                <strong>Pickup:</strong> Sample Malwa Rasoi, Scheme 54, Vijay Nagar
              </div>
              <div>
                <strong>Drop:</strong> Customer Location, Vijay Nagar, Indore
              </div>
              <div className="text-zinc-500">Est. Distance: ~1.8 km • Est. Payout: ₹42 (illustrative)</div>
            </div>

            {otpMsg && (
              <div className="bg-zinc-100 border border-zinc-300 rounded-xl p-2.5 text-[11px] text-zinc-800">
                {otpMsg}
              </div>
            )}

            {stage === "OFFER" && (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => setStage("REJECTED")}
                  className="py-2.5 rounded-xl border border-zinc-300 text-xs font-bold text-zinc-700 hover:bg-zinc-100"
                >
                  Reject
                </button>
                <button
                  onClick={() => setStage("HEADING_PICKUP")}
                  className="py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800"
                >
                  Accept Delivery
                </button>
              </div>
            )}

            {stage === "HEADING_PICKUP" && (
              <div className="space-y-2.5">
                <div className="text-[11px] text-zinc-500">
                  Enter Restaurant Pickup OTP (Demo OTP: <strong>{DEMO_PICKUP_OTP}</strong>)
                </div>
                <input
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="4-digit Pickup OTP"
                  className="w-full border border-zinc-300 rounded-xl px-3.5 py-2 text-sm"
                />
                <button
                  onClick={handlePickup}
                  className="w-full py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800"
                >
                  Confirm Food Pickup
                </button>
              </div>
            )}

            {stage === "PICKED_UP" && (
              <div className="space-y-2.5">
                <div className="text-[11px] text-zinc-500">
                  Enter Customer Delivery OTP (Demo OTP: <strong>{DEMO_DELIVERY_OTP}</strong>)
                </div>
                <input
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="4-digit Delivery OTP"
                  className="w-full border border-zinc-300 rounded-xl px-3.5 py-2 text-sm"
                />
                <button
                  onClick={handleDeliver}
                  className="w-full py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-bold hover:bg-zinc-800"
                >
                  Complete Delivery
                </button>
              </div>
            )}

            {(stage === "DELIVERED" || stage === "REJECTED") && (
              <button
                onClick={() => {
                  setStage("OFFER");
                  setOtpMsg(null);
                  setOtpInput("");
                }}
                className="w-full py-2.5 rounded-xl border border-zinc-300 text-xs font-bold text-zinc-800 hover:bg-zinc-100"
              >
                Reset Preview Request
              </button>
            )}
          </div>

          {/* Monochrome Route Visual + Safety Info */}
          <div className="bg-white border border-zinc-200 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-zinc-900">Route Preview (Schematic)</span>
              <span className="text-[10px] text-zinc-500">Google Maps SDK Pending</span>
            </div>
            <div className="h-44 rounded-2xl bg-zinc-100 border border-zinc-200 overflow-hidden flex items-center justify-center">
              <svg viewBox="0 0 280 140" className="w-full h-full">
                <path
                  d="M0 35 H280 M0 75 H280 M0 110 H280 M60 0 V140 M140 0 V140 M215 0 V140"
                  stroke="#E4E4E7"
                  strokeWidth="4"
                />
                <path
                  d="M45 105 C95 105, 110 42, 165 48 S220 75, 240 32"
                  stroke="#374151"
                  strokeWidth="4"
                  fill="none"
                  strokeDasharray="7 5"
                />
                <circle cx="45" cy="105" r="8" fill="#18181B" />
                <circle cx="240" cy="32" r="8" fill="#52525B" />
              </svg>
            </div>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Live GPS streaming uses authenticated Socket.IO (`rider:location`) and stops automatically when delivery finishes. Real map tiles require a restricted Google Maps API key.
            </p>
          </div>
        </div>
      )}

      <div className="text-xs text-zinc-500 flex flex-wrap gap-4 pt-2">
        <Link href="/" className="hover:text-zinc-900 underline">← Customer App</Link>
        <Link href="/partner" className="hover:text-zinc-900 underline">Open Partner Portal →</Link>
        <a href="http://localhost:3000" target="_blank" rel="noreferrer" className="hover:text-zinc-900 underline">
          Open Admin Dashboard (3000) →
        </a>
      </div>
    </div>
  );
}
