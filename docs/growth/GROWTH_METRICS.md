# BiteRoute — Growth Metrics & Funnel Definitions

> **Strict Integrity Rule:** **NEVER** merge QR scans, impressions, app downloads, registrations, and paid/delivered orders into one metric!

## Funnel Stages (Separated in `GET /v1/growth/analytics`)
1. **QR Scans** (`restaurant_qr_codes.scan_count`) — Physical/menu interest only.
2. **App Downloads** — **External metric** (Google Play Console / App Store Connect export; returned as `null` in DB API rather than invented!).
3. **Registrations** (`users` count where `role = CUSTOMER`).
4. **First-Order Customers** — Distinct customers with ≥1 `DELIVERED` order.
5. **Repeat Customers** — Distinct customers with ≥2 `DELIVERED` orders.
6. **Active Customers (30d)** — Distinct customers with ≥1 `DELIVERED` order in last 30 days.
7. **Active Meal Subscribers** — `customer_subscriptions` with `status = ACTIVE`.
8. **Referral Conversion (%)** — `(rewardedReferrals / totalReferralSignups) × 100`.
9. **CAC (INR)** — `(Actual Marketing Spend + Promo Cost) / New First-Order Customers`.
10. **Restaurant Activation & Retention** — Approved active kitchens placing ≥1 order/week.
11. **Average Order Value (AOV)** — Mean `total_amount` across `DELIVERED` orders.
