import path from "path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config();

export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT || 5000),
  DATABASE_URL: process.env.DATABASE_URL || "",
  CORS_ORIGINS: (process.env.CORS_ORIGINS || "http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5176,http://127.0.0.1:5173,http://127.0.0.1:5174,http://127.0.0.1:5175,http://127.0.0.1:5176,http://localhost:3000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || "dev_dinefast_access_secret_min_32_chars",
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || "dev_dinefast_refresh_secret_min_32_chars",
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || "14d",
  OTP_SANDBOX_MODE: process.env.OTP_SANDBOX_MODE !== "false",
  SMS_PROVIDER: (process.env.SMS_PROVIDER || "").toLowerCase(),
  MSG91_AUTH_KEY: process.env.MSG91_AUTH_KEY || "",
  MSG91_TEMPLATE_ID: process.env.MSG91_TEMPLATE_ID || "",
  MSG91_SENDER_ID: process.env.MSG91_SENDER_ID || "DNFAST",
  FAST2SMS_API_KEY: process.env.FAST2SMS_API_KEY || "",
  FAST2SMS_ROUTE: (process.env.FAST2SMS_ROUTE || "otp").toLowerCase(),
  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || "",
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN || "",
  TWILIO_FROM_NUMBER: process.env.TWILIO_FROM_NUMBER || "",
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || "",
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || "",
  RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET || "",
  RAZORPAY_ROUTE_ENABLED: process.env.RAZORPAY_ROUTE_ENABLED === "true",
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || "",
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || "",
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || "",
  GOOGLE_MAPS_API_KEY: process.env.GOOGLE_MAPS_API_KEY || "",
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID || "",
  FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL || "",
  FIREBASE_PRIVATE_KEY: process.env.FIREBASE_PRIVATE_KEY || "",
};

export function isRazorpayConfigured(): boolean {
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}

export function getActiveSmsProvider(): "msg91" | "fast2sms" | "twilio" | null {
  if (env.SMS_PROVIDER === "msg91" && env.MSG91_AUTH_KEY && env.MSG91_TEMPLATE_ID) return "msg91";
  if (env.SMS_PROVIDER === "fast2sms" && env.FAST2SMS_API_KEY) return "fast2sms";
  if (env.SMS_PROVIDER === "twilio" && env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER) {
    return "twilio";
  }
  // Auto-detect if credentials are set without explicitly setting SMS_PROVIDER
  if (!env.SMS_PROVIDER) {
    if (env.MSG91_AUTH_KEY && env.MSG91_TEMPLATE_ID) return "msg91";
    if (env.FAST2SMS_API_KEY) return "fast2sms";
    if (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER) return "twilio";
  }
  return null;
}
