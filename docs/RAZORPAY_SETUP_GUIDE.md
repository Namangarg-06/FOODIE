# BiteRoute — Razorpay Test Mode & Live Setup Guide

> **Safety Rule:** Always start in **Test Mode** (`rzp_test_*`). **NEVER** commit `RAZORPAY_KEY_SECRET` or `RAZORPAY_WEBHOOK_SECRET` to GitHub, Flutter apps, or Next.js frontend code.

## 1. Create Account & Get Test Mode Keys
1. Sign up at https://dashboard.razorpay.com.
2. Keep the dashboard toggle on **Test Mode**.
3. Go to **Account & Settings → API Keys → Generate Test Key**.
4. Copy `Key ID` and `Key Secret` into your local **`.env`** only:
   ```env
   RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
   RAZORPAY_KEY_SECRET=xxxxxxxx
   RAZORPAY_WEBHOOK_SECRET=your_random_webhook_secret
   ```

## 2. Configure Webhook Receiver
1. In Razorpay Dashboard → **Account & Settings → Webhooks → Add New Webhook**:
   - **URL:** `https://api.yourdomain.com/v1/payments/webhooks/razorpay` *(use ngrok locally for Test Mode)*
   - **Secret:** Same value as `RAZORPAY_WEBHOOK_SECRET`
   - **Events to enable:**
     - `payment.captured`
     - `order.paid`
     - `payment.failed`
     - `refund.processed`
     - `refund.failed`

## 3. Marketplace Settlements (Important!)
- Standard **Razorpay Payment Gateway** settles customer payments into **BiteRoute's merchant bank account**.
- Automated split payouts to restaurants/riders require separate KYC approval for **Razorpay Route** or **RazorpayX Payouts**.

## 4. Before Switching to Live Mode (`rzp_live_*`)
- Complete Razorpay business KYC & website compliance check.
- Complete Step 17 Advocate & CA review (GST Sec 9(5), refund/cancellation policies).
- Pass all payment & webhook tests in Test Mode (success, failure, invalid signature, duplicate callback, duplicate webhook, partial & full refund).
