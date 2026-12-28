import { env, getActiveSmsProvider } from "./env";
import { AppError } from "../middleware/error";

function digitsOnly(phone: string): string {
  return phone.replace(/\D/g, "");
}

function toIndian10Digit(phone: string): string {
  const d = digitsOnly(phone);
  return d.length > 10 ? d.slice(-10) : d;
}

function toE164India(phone: string): string {
  const trimmed = phone.trim();
  if (trimmed.startsWith("+")) return `+${digitsOnly(trimmed)}`;
  return `+91${toIndian10Digit(trimmed)}`;
}

export async function sendOtpSms(
  phone: string,
  otpCode: string,
): Promise<{ mode: "SMS" | "SANDBOX"; provider?: string }> {
  const provider = getActiveSmsProvider();

  if (!provider) {
    if (env.OTP_SANDBOX_MODE) {
      console.log(`[OTP SANDBOX] Phone=${phone} OTP=${otpCode}`);
      return { mode: "SANDBOX" };
    }
    throw new AppError(
      "SMS provider is not configured. Set MSG91_AUTH_KEY + MSG91_TEMPLATE_ID (or FAST2SMS_API_KEY / Twilio credentials) in server environment variables.",
      503,
    );
  }

  if (provider === "msg91") {
    const mobile = `91${toIndian10Digit(phone)}`;
    const res = await fetch("https://control.msg91.com/api/v5/otp", {
      method: "POST",
      headers: {
        authkey: env.MSG91_AUTH_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        template_id: env.MSG91_TEMPLATE_ID,
        mobile,
        otp: otpCode,
        sender: env.MSG91_SENDER_ID || undefined,
      }),
    });
    const json = (await res.json().catch(() => ({}))) as any;
    if (!res.ok || json?.type === "error") {
      throw new AppError(json?.message || `MSG91 SMS failed (HTTP ${res.status})`, 502);
    }
    return { mode: "SMS", provider: "msg91" };
  }

  if (provider === "fast2sms") {
    const numbers = toIndian10Digit(phone);
    const payload =
      env.FAST2SMS_ROUTE === "q"
        ? {
            route: "q",
            message: `Your DINE FAST login OTP is ${otpCode}. Valid for 5 minutes.`,
            numbers,
          }
        : {
            route: "otp",
            variables_values: otpCode,
            numbers,
          };
    const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: {
        authorization: env.FAST2SMS_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const json = (await res.json().catch(() => ({}))) as any;
    if (!res.ok || json?.return === false) {
      const msg = Array.isArray(json?.message) ? json.message.join(", ") : json?.message;
      throw new AppError(msg || `Fast2SMS failed (HTTP ${res.status})`, 502);
    }
    return { mode: "SMS", provider: "fast2sms" };
  }

  // Twilio SMS API
  const auth = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString("base64");
  const body = new URLSearchParams({
    To: toE164India(phone),
    From: env.TWILIO_FROM_NUMBER,
    Body: `Your DINE FAST login OTP is ${otpCode}. Valid for 5 minutes. Do not share this code.`,
  });
  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    },
  );
  const json = (await res.json().catch(() => ({}))) as any;
  if (!res.ok) {
    throw new AppError(json?.message || `Twilio SMS failed (HTTP ${res.status})`, 502);
  }
  return { mode: "SMS", provider: "twilio" };
}
