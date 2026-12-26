# BiteRoute — Step 31 Security, Performance & E2E Readiness Report

> **Strict Honesty Rule:** **0 automated or manual runtime tests were executed inside this sandbox** (`Access is denied.` on Windows terminal tool). **0 fabricated benchmark numbers** are reported. Every finding below comes from **direct static source-code inspection**.

---

## 1. Security Vulnerabilities Found & Fixed (Cumulative Steps 22–31)
| Severity | File | Vulnerability | Status |
| :--- | :--- | :--- | :--- |
| **CRITICAL** | `intelligence.controller.ts` / `.service.ts` | Cross-partner IDOR on `GET /v1/intelligence/restaurants/:id/insights` + leaked `partner.userId` | **FIXED (Step 22)** |
| **CRITICAL** | `intelligence.service.ts` | Wrong Prisma field `MenuItem.price` instead of `basePrice` (broke `tsc` & runtime) | **FIXED (Step 23)** |
| **CRITICAL** | `payments.service.ts` | Partial refund over-refund (ignored prior `INITIATED`/`PROCESSED` refunds) | **FIXED (Step 29)** |
| **HIGH** | `orders.controller.ts` | `deliveryAssignment: true` leaked internal `pickupOtp` & `rejectedByPartnerIds` to customers | **FIXED (Step 31)** |
| **HIGH** | `orders.controller.ts` | Non-atomic `cancel()` race condition if order advances concurrently | **FIXED (Step 31)** |
| **HIGH** | `payments.service.ts` | Out-of-order webhook/callback could overwrite `order.status` back to `PLACED` | **FIXED (Step 29)** |
| **HIGH** | `tracking.service.ts` | `NaN`/`Infinity`/`(0,0)` GPS coordinates bypassed `< -90 / > 90` check | **FIXED (Step 30)** |
| **HIGH** | `restaurants.controller.ts` | `searchFoods` missed `isRemovedByAdmin: false` filter | **FIXED (Step 24)** |
| **HIGH** | `admin_web/src/lib/api.ts` | Missing JWT refresh-token rotation & `401` logout redirect | **FIXED (Step 22)** |
| **MEDIUM** | `env.validation.ts` & `tracking.gateway.ts` | Default `CORS_ORIGINS` omitted `http://localhost:3001` | **FIXED (Step 22)** |

### Controls Verified Intact (Static Inspection)
- `AdminService.listCustomers` uses strict `select` — zero `passwordHash` leakage.
- `SupportService.getTicketDetail` & `addMessage` strictly hide `isInternalNote` from non-admins.
- `OrdersController.track` restricts access to `customerId === user.id` and omits rider private phone/bank fields.
- `PaymentsService` keeps `RAZORPAY_KEY_SECRET` server-only, uses `rawBody: true` + `timingSafeEqual` HMAC-SHA256, and deduplicates `webhook_events`.
- `TrackingGateway` disconnects unauthenticated sockets and restricts `rider:location` strictly to the assigned rider.

---

## 2. Automated vs Manual Test Matrix (Ready to Execute Locally)
- **Automated (Written — Pending Your Node 22 LTS + Postgres Execution):**
  - `pnpm --filter @biteroute/api test` *(all unit specs incl. `auth`, `roles`, `partner`, `delivery`, `admin`, `cart`, `geo`, `media`, `payments`, `tracking`, `subscriptions`, `loyalty`, `growth`, `reviews`, `support`, `pilot`, `intelligence`, `health`)*
  - `pnpm --filter @biteroute/api test:e2e`
  - `pnpm --filter @biteroute/db verify-crud`
  - `pnpm --filter @biteroute/admin-web typecheck && pnpm --filter @biteroute/admin-web build`
  - `pnpm --filter @biteroute/web build`
  - `flutter analyze && flutter test` across `customer_app`, `restaurant_app`, `delivery_app`
- **Manual E2E (Pending Real Devices & Sandbox Keys):**
  - Full 19-step order journey (`Customer ↔ Restaurant ↔ Rider ↔ Admin`)
  - Razorpay Test Mode: success, failure, cancelled, tampered signature, duplicate webhook, partial & full refund
  - 2-device real GPS tracking, permission denial, stale GPS (>10m), network drop, completion stop

---

## 3. Performance Measurements (Honest Status)
- **Actual p50/p95 latency, memory, and CPU benchmarks:** **NOT measured yet** — requires running `apps/api` against live PostgreSQL.
- Existing pagination & indexes verified in `schema.prisma` (`restaurants`, `search-foods`, `notifications`, `orders`, `admin`, `reviews`).

---

## 4. Mandatory Pre-Launch Issues Checklist (Must Be Done Before Public Launch)
1. **Install Node.js 22 LTS** (replaces Node v24 `spawn EPERM`) and start **PostgreSQL** (Docker Desktop or Neon/Supabase).
2. **Run all Prisma migrations, `verify-crud`, Jest/E2E suites, Next.js builds, and Flutter tests** — fix any compiler/runtime errors found.
3. **Wire remaining external SDKs & adapters:**
   - **Razorpay Test → Live** keys + `razorpay_flutter` + **Route/X** for automated payouts.
   - **Google Maps** restricted keys + `google_maps_flutter` + `socket_io_client`.
   - **Firebase / FCM** (`firebase-admin` + `firebase_messaging` + `google-services.json`).
   - **S3 / R2 / MinIO** presigned PUT upload signer + `image_picker`.
   - **SMS OTP provider** (Twilio / MSG91 adapter in `verification-delivery.service.ts`).
4. **Add `@nestjs/schedule` cron jobs:** unpaid `PENDING_PAYMENT` order expiry, FSSAI expiry reminders, `purgeExpiredLocationLogs(30)`, daily subscription meal generation, and automatic referral reward credit on first delivered order.
5. **Enforce fine-grained `AdminRoleAssignment` guard** (`CITY_MANAGER`, `FINANCE_MANAGER`, etc.) on Admin controllers.
6. **Complete Flutter native runner folders (`android/`, `ios/`)** + full `My Subscriptions` purchase/skip/pause/resume UI + in-app DPDP Account Deletion.
7. **Complete `pnpm audit` + Step 17 Advocate & CA sign-off + HTTPS production deployment + encrypted backup restore drill.**

**Overall Verdict: NOT Production-Ready Yet (Hardened Pre-Alpha — Ready for Full Local & Staging QA).**
