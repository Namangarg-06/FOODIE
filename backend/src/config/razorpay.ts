import crypto from "crypto";
import Razorpay from "razorpay";
import { env, isRazorpayConfigured } from "./env";

let client: Razorpay | null = null;

export function getRazorpayClient(): Razorpay | null {
  if (!isRazorpayConfigured()) return null;
  if (!client) {
    client = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }
  return client;
}

export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string,
): boolean {
  if (!env.RAZORPAY_KEY_SECRET) return false;
  const expected = crypto
    .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
  if (!env.RAZORPAY_WEBHOOK_SECRET) return false;
  const expected = crypto
    .createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function createRouteTransfer(params: {
  accountId: string;
  amountPaise: number;
  settlementId: string;
  notes?: Record<string, string>;
}): Promise<{
  mode: "RAZORPAY_ROUTE" | "MANUAL_SANDBOX";
  transferId?: string;
  status: string;
  message: string;
}> {
  if (!isRazorpayConfigured() || !env.RAZORPAY_ROUTE_ENABLED) {
    return {
      mode: "MANUAL_SANDBOX",
      status: "PENDING",
      message:
        "Razorpay Route is not enabled (set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_ROUTE_ENABLED=true after Razorpay Route KYC approval). Record manual NEFT/IMPS UTR instead.",
    };
  }

  const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/transfers", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      account: params.accountId,
      amount: params.amountPaise,
      currency: "INR",
      notes: {
        settlementId: params.settlementId,
        ...(params.notes || {}),
      },
    }),
  });

  const json = (await res.json().catch(() => ({}))) as any;
  if (!res.ok) {
    throw new Error(json?.error?.description || `Razorpay Route error (HTTP ${res.status})`);
  }

  return {
    mode: "RAZORPAY_ROUTE",
    transferId: json.id,
    status: json.status || "PROCESSING",
    message: `Razorpay Route transfer initiated (${json.id}).`,
  };
}
