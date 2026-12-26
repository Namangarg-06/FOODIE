# BiteRoute — Development Progress Tracker

> **Last Updated:** 2026-12-26  
> **Rule:** Never mark a check as `Done` or `Installed` until it has been **actually verified**.

---

## 1. Current Status Summary

- **Active Milestone:** **M1 — Project Foundation, Monorepo Structure & Documentation** (Completed, awaiting your review & approval)
- **Next Milestone:** **M0 Verification (Your Computer Check)** → then **M2 (Docker Infra + NestJS API Skeleton)**
- **Application Code Written:** **None yet** (strictly following your instruction to complete foundation & docs first)

---

## 2. Environment Inspection Status

> **Honest Status Note:** I attempted to inspect your computer through the terminal tool, but sandbox commands returned `Access is denied.` and running `node -v` outside the sandbox was declined. I did **not** assume or guess any versions. All items below are marked **Pending Verification** until you run the commands in PowerShell and share the output.

| Software | Needed For | Recommended Version | Status |
| :--- | :--- | :--- | :--- |
| **Node.js** | NestJS API & Next.js Admin | `v20.x` or `v22.x` LTS | Pending Verification |
| **npm** | Bundled with Node.js | Comes with Node | Pending Verification |
| **pnpm** | Monorepo package manager | `v9.15.0` | Pending Verification |
| **Git** | Version control & GitHub | Latest | Pending Verification |
| **Flutter SDK** | All 3 mobile apps | Latest Stable | Pending Verification |
| **Dart SDK** | Bundled with Flutter | Comes with Flutter | Pending Verification |
| **Android Studio / SDK** | Android builds & emulator | Latest | Pending Verification |
| **Java JDK** | Android Gradle builds | JDK 17 | Pending Verification |
| **Docker Desktop** | Local Postgres+PostGIS, Redis, MinIO, Mailpit | Latest | Pending Verification |
| **VS Code** | Code editor | Latest | Pending Verification |
| **Chrome** | Next.js Admin & Flutter web tools | Latest | Pending Verification |

### Commands to Run in PowerShell (Safe — Read-Only!)
*(See full explanations in [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md))*
```powershell
node -v
npm -v
pnpm -v
git --version
flutter --version
dart --version
flutter doctor -v
docker --version
java -version
```

---

## 3. Milestone Tracker

| ID | Milestone | Status | Tests Verified | User Approved |
| :--- | :--- | :--- | :--- | :--- |
| **M0** | Environment Inspection, Missing Software & Git/GitHub | Waiting on user tool check | No | Pending |
| **M1** | Project Foundation, Monorepo Structure & Documentation | Ready for review | Docs & structure created (no runnable code yet) | Pending |
| **M2** | Local Docker Infra + NestJS API Skeleton | Not started | — | — |
| **M3** | Prisma Schema, Migrations, Seed Data & Auth/RBAC | Not started | — | — |
| **M4** | Discovery/Menu APIs + `packages/flutter_core` | Not started | — | — |
| **M5** | Customer App (Flutter) — Discovery & Menus | Not started | — | — |
| **M6** | Cart, Coupons, Checkout & Razorpay Test Mode | Not started | — | — |
| **M7** | Restaurant / Business Partner App (Flutter) | Not started | — | — |
| **M8** | Delivery Partner App (Flutter) + Google Maps Tracking | Not started | — | — |
| **M9** | Mess & Tiffin Meal Subscriptions | Not started | — | — |
| **M10** | Reviews, FCM Push Notifications & Support | Not started | — | — |
| **M11** | Admin Web Dashboard (Next.js) | Not started | — | — |
| **M12** | E2E Testing, Security Audit, CI/CD & Launch Prep | Not started | — | — |

---

## 4. Files Created / Updated in Milestone 1

### Core Documentation (Root)
- `PROJECT_PLAN.md`
- `SYSTEM_ARCHITECTURE.md`
- `DATABASE_DESIGN.md`
- `API_DOCUMENTATION.md`
- `DEVELOPMENT_ROADMAP.md`
- `DEVELOPMENT_PROGRESS.md`
- `README.md`
- `docs/SETUP_GUIDE.md`

### Monorepo Foundation & Config
- `package.json`
- `pnpm-workspace.yaml`
- `turbo.json`
- `tsconfig.base.json`
- `.gitignore`
- `.env.example`
- `infra/docker-compose.yml`
- `packages/shared-types/package.json`
- `packages/shared-types/tsconfig.json`
- `packages/shared-types/src/index.ts`

### App & Package Placeholders (No App Code Yet)
- `apps/customer_app/README.md`
- `apps/restaurant_app/README.md`
- `apps/delivery_app/README.md`
- `apps/admin_web/README.md`
- `apps/api/README.md`
- `packages/flutter_core/README.md`
- `packages/db/README.md`

---

## 5. Architecture Decisions Log

| Date | Decision | Reason |
| :--- | :--- | :--- |
| 2026-12-26 | Switched from Expo/combined web to **3 separate Flutter apps + Next.js Admin + NestJS API** | Matches user's final explicit technology & app requirements |
| 2026-12-26 | Added **shared `packages/flutter_core` Dart package** | Prevents duplicating theme, API client, JWT refresh, and models across 3 Flutter apps |
| 2026-12-26 | Selected **Modular Monolith** (NestJS) over microservices for v1 | Easier for a beginner to build, debug & host, while cleanly split for future scaling |
| 2026-12-26 | Added full **Mess & Tiffin subscription schema** (`subscription_plans`, `subscription_daily_menus`, `subscriptions`, `subscription_meals`) | Supports weekly/monthly plans, daily menus, pause, resume, skip cutoffs & exact daily kitchen counts |
| 2026-12-26 | Selected **PostgreSQL + PostGIS + Prisma ORM**, **FCM**, **Google Maps**, **Razorpay** | Matches required stack; integer paise currency avoids floating-point bugs |

---

## 6. External Services Needed Later

- [ ] GitHub repository (Milestone 0)
- [ ] Razorpay Test Mode API keys (Milestone 6)
- [ ] Google Maps Platform API keys with strict restrictions (Milestone 8)
- [ ] Firebase project + FCM service account & mobile config files (Milestone 10)

---

## 7. Next Immediate Action

1. Review the 6 foundation documents.
2. Run the read-only PowerShell commands in **Section 2** and paste the output here.
3. Reply **"Approved"** when you are ready for **Milestone 0 (missing installs + Git/GitHub)** and **Milestone 2 (Docker infra + NestJS API skeleton)**.

---

## 8. Step 2 Update — Initial NestJS Backend & Prisma Database Layer

> **Date:** 2026-12-26  
> **Code Status:** Written (ready to install, migrate & test)  
> **Test Status:** **NOT RUN YET** — terminal execution in sandbox failed with `Access is denied.` and running outside sandbox was previously declined. Never mark Step 2 as verified until you run the commands below and confirm green output.

### Files Created in Step 2
- **Database package (`packages/db/`):** `package.json`, `tsconfig.json`, `src/index.ts`, `prisma/schema.prisma` (30 PostgreSQL tables), `prisma/seed.ts` (clearly labeled dev-only seed)
- **Backend API (`apps/api/`):**
  - Config & bootstrap: `package.json`, `tsconfig.json`, `tsconfig.build.json`, `nest-cli.json`, `src/main.ts`, `src/app.module.ts`, `src/config/env.validation.ts`
  - Prisma service: `src/prisma/prisma.module.ts`, `src/prisma/prisma.service.ts`
  - Security & common layer: `JwtAuthGuard`, `RolesGuard`, `@Public()`, `@Roles()`, `@CurrentUser()`, `AllExceptionsFilter`, `TransformResponseInterceptor`, `RequestIdMiddleware`, `password.util.ts` (`bcryptjs` cost 12)
  - 14 NestJS modules: `health` (+ unit test `health.controller.spec.ts`), `auth` (register/login/refresh/logout + `JwtStrategy`), `users`, `restaurants`, `categories`, `menus`, `addresses`, `orders`, `payments`, `delivery`, `subscriptions`, `notifications`, `reviews`, `admin`
  - E2E test template: `test/jest-e2e.json`, `test/health.e2e-spec.ts`
- **Bug fixes applied during review:** added typed `LogoutDto` so `ValidationPipe` (`forbidNonWhitelisted`) accepts `refreshToken`; used `SubscriptionStatus.ACTIVE` enum in `AdminController`.
- **`.env.example`:** Verified present with placeholder values only (no real secrets).

### Remaining Verification Steps (Must Run in PowerShell)
1. Copy env file: `Copy-Item .env.example .env`
2. Start PostgreSQL (via Docker Desktop): `pnpm infra:up`
3. Install dependencies: `pnpm install`
4. Generate Prisma client & run initial migration:
   - `pnpm --filter @biteroute/db generate`
   - `pnpm --filter @biteroute/db migrate:dev -- --name init_biteroute`
5. Seed sample dev data (optional, dev only): `pnpm db:seed`
6. Build & test backend:
   - `pnpm --filter @biteroute/db build`
   - `pnpm --filter @biteroute/api build`
   - `pnpm --filter @biteroute/api test`
   - `pnpm --filter @biteroute/api test:e2e`
7. Start backend: `pnpm dev:api`
8. Test health checks:
   - `http://localhost:4000/v1/health`
   - `http://localhost:4000/v1/health/ready`
   - `http://localhost:4000/docs` (Swagger UI)

---

## 9. Step 3 Update — Complete Authentication & User Management

> **Date:** 2026-12-26  
> **Code Status:** Implemented cleanly in `apps/api` and `packages/db`  
> **Previous Step Status (Honest Report):** Step 2's runtime commands (`pnpm install`, `prisma migrate dev`, server start, Jest tests) have **not** been executed in this environment because sandbox commands fail with `Access is denied.` and running outside the sandbox was declined.  
> **Test Status:** Unit tests (`auth.service.spec.ts`, `roles.guard.spec.ts`, `health.controller.spec.ts`) and E2E tests (`health.e2e-spec.ts`, `auth-rbac.e2e-spec.ts`) are written and **await execution** in PowerShell.

### Implemented in Step 3
- Aligned all 4 roles: `CUSTOMER`, `RESTAURANT_PARTNER`, `DELIVERY_PARTNER`, `ADMIN` (renamed `RESTAURANT_OWNER` → `RESTAURANT_PARTNER` across `schema.prisma`, `shared-types`, `seed.ts`, and API).
- Added Prisma models `VerificationCode` (`verification_codes`) and `PartnerDocument` (`partner_documents`) + lockout/verification/session metadata columns.
- Added secure CLI script `packages/db/prisma/create-admin.ts` (no public admin signup route).
- Built `VerificationDeliveryService` (real SMTP via `nodemailer` for Mailpit/email; strict `503` in prod when unconfigured; zero hardcoded OTPs; zero OTP leakage).
- Expanded `AuthModule` (customer/partner/delivery registration, non-admin & dedicated admin login, lockout after 5 failed logins, OTP request/verify, forgot/reset password revoking all sessions, session list/revoke, strict `@Throttle` limits).
- Expanded `UsersController` (profile update resets verified timestamp on email/phone change; `change-password` revokes all active sessions).
- Expanded `AddressesController` (added `PATCH /v1/addresses/:id`).
- Created `PartnerModule` (`/v1/partner/profile`, `/v1/partner/documents`) strictly for `RESTAURANT_PARTNER`.
- Expanded `DeliveryController` (profile update, KYC doc submit/list, blocks going online until `APPROVED`).
- Expanded `AdminController` (pending queues, partner/rider approval, KYC doc review).
- Added comprehensive unit tests (`auth.service.spec.ts`, `roles.guard.spec.ts`) and E2E tests (`auth-rbac.e2e-spec.ts`).

### Remaining Configuration Requirements
- **Real SMS OTPs:** Configure `SMS_PROVIDER` + provider adapter (Twilio / MSG91 / AWS SNS) for live phone OTP delivery.
- **Production Email:** Replace local Mailpit (`localhost:1025`) with a real SMTP provider (SES, Resend, Postmark, etc.).
- **KYC File Uploads:** Currently accepts document `fileUrl` (presigned MinIO/S3 direct upload endpoint will be added in the next media/vendor milestone).
- **Run Verification Suite:** Run `pnpm install`, `pnpm infra:up`, `migrate:dev`, `build`, `create-admin`, `test`, and `test:e2e` from PowerShell and share results.

---

## 10. Step 4 Update — BiteRoute Customer Mobile App (Flutter) + Cart/Orders/Search APIs

> **Date:** 2026-12-26  
> **Code Status:** Implemented in `apps/customer_app` and missing backend endpoints added in `apps/api`  
> **Test Status:** **NOT EXECUTED HERE** (sandbox shell returned `Access is denied.` and running outside sandbox was declined). Pending your PowerShell run with Flutter & NestJS.

### Key Deliverables
- Original **BiteRoute** visual identity: **Emerald Teal (`#0E7C66`) + Saffron Gold (`#F4A236`)**, crisp white Light Theme + sleek Dark Theme (zero Zomato/Swiggy branding).
- **Backend additions (`apps/api`):** `CartModule`, `CouponsModule`, `POST /orders`, `POST /orders/:id/cancel`, `POST /orders/:id/reorder`, `GET /restaurants/search-foods`, and extended restaurant filters/sorting.
- **Flutter Customer App (`apps/customer_app`):** Riverpod + GoRouter + Dio (JWT attach + refresh rotation) + `flutter_secure_storage` + clean `core/` → `data/` → `providers/` → `features/` layers.
- **Tests written:** `cart_calculation_test.dart`, `api_error_test.dart`, `onboarding_widget_test.dart`.
- **Other 3 apps untouched:** `restaurant_app`, `delivery_app`, and `admin_web` remain placeholders per roadmap.

---

## 11. Step 5 Update — BiteRoute Restaurant Partner App + Full Partner Backend APIs

> **Date:** 2026-12-26  
> **Code Status:** Implemented in `apps/restaurant_app`, `apps/api/src/modules/partner`, and `packages/db/prisma/schema.prisma`  
> **Test Status:** **NOT EXECUTED HERE** (sandbox shell returned `Access is denied.` and running outside sandbox was declined). Pending your PowerShell verification.

### Highlights
- **Strict isolation & security:** Every partner query checks `partnerId` ownership; new restaurants & mess providers start `PENDING`; order status skips are blocked; bank account numbers are returned masked; estimated sales are strictly separated from confirmed `payout_settlements`.
- **Unit tests added:** `apps/api/src/modules/partner/partner.service.spec.ts` and `apps/restaurant_app/test/partner_app_test.dart`.
- **Customer app untouched.**

---

## 12. Step 6 Update — BiteRoute Delivery Partner App + Atomic Dispatch Backend

> **Date:** 2026-12-26  
> **Code Status:** Implemented in `apps/delivery_app`, `apps/api/src/modules/delivery`, `orders.controller.ts` (`/track`), and `packages/db/prisma/schema.prisma`  
> **Test Status:** **NOT EXECUTED HERE** (sandbox shell returned `Access is denied.` and running outside sandbox was declined). Pending PowerShell verification.

### Security & Reliability Highlights
- Admin approval gate enforced on going online, viewing offers, and accepting offers.
- Atomic conditional `updateMany` inside Prisma transaction guarantees **zero duplicate assignments** (`409 Conflict` for second rider).
- Customer delivery OTP strictly verified before marking `DELIVERED`.
- Location sharing strictly gated behind explicit `locationConsentGranted` + online status.
- Bank numbers masked; `/orders/:id/track` exposes zero private rider details.
- Tests written: `delivery.service.spec.ts` and `delivery_app_test.dart`.

---

## 13. Step 7 Update — BiteRoute Admin Web Dashboard (Next.js) + Full Admin Backend

> **Date:** 2026-12-26  
> **Code Status:** Implemented in `apps/admin_web` (13 pages), `apps/api/src/modules/admin`, and `packages/db/prisma/schema.prisma` (now 39 tables)  
> **Test / Screenshot Status:** **NOT EXECUTED / NO SCREENSHOTS CAPTURED** (sandbox shell returned `Access is denied.` and running outside sandbox was declined). Pending your PowerShell run.

### Highlights
- **No public admin signup page** — dedicated `/login` only.
- **GOV vs Platform Revenue** strictly separated in both API (`AdminService`) and UI (`/`, `/commissions`).
- **Audit logging** automatically recorded on approvals, suspensions, commissions, coupons, banners, tickets, and settings.
- **Unit test added:** `apps/api/src/modules/admin/admin.service.spec.ts`.
- All 3 Flutter apps remain untouched.

---

## 14. Step 8 Update — Complete Onboarding, Verification, Menu & Media Architecture

> **Date:** 2026-12-26  
> **Code Status:** Implemented in `apps/api/src/modules/media`, extended `partner`, `admin`, `cart`, `menus`, `restaurants`, `apps/admin_web`, and `packages/db/prisma/schema.prisma` (now 41 tables)  
> **Test Status:** **NOT EXECUTED HERE** (sandbox shell returned `Access is denied.` and running outside sandbox was declined).

### Key Additions
- Added `MediaModule` with strict MIME/size checks & UUID S3/MinIO object keys (no blobs in DB) + `media.service.spec.ts`.
- Added `DOCUMENTS_REQUIRED` status, `VerificationHistory` trail, `discountedPrice`/`isBestseller`/`isRemovedByAdmin`, category edit/delete/reorder, customization groups CRUD, admin menu moderation (`ModerateMenuItemDto`).
- Updated `CartService` & `MenusController` so unavailable/removed/temporarily closed items can never be ordered.

---

## 15. Step 9 Update — End-to-End Cart, Checkout & Order Management

> **Date:** 2026-12-26  
> **Code Status:** Extended existing `cart`, `orders`, `partner`, `notifications` modules + `geo.util.ts` + `refunds` table (now 42 tables)  
> **Test Status:** **NOT EXECUTED HERE** (sandbox shell returned `Access is denied.` and running outside sandbox was declined).

### Highlights
- Fixed `acceptOrder` and `rejectOrder` return statements & wired real customer notifications.
- Added `geo.util.spec.ts` and `cart.service.spec.ts`; updated `partner.service.spec.ts` for `NotificationsService` + `deliveryAssignment.upsert`.
- Never simulates payment success — orders remain `PENDING_PAYMENT` until verified Razorpay payment milestone!

---

## 16. Step 10 Update — Razorpay Integration (Test Mode), Webhooks, COD & Refunds

> **Date:** 2026-12-26  
> **Code Status:** Implemented in `apps/api/src/modules/payments`, `main.ts` (`rawBody: true`), `apps/admin_web/src/app/payments/page.tsx`, and `packages/db/prisma/schema.prisma` (now 43 tables)  
> **Test Status:** **NOT EXECUTED HERE** (sandbox shell returned `Access is denied.` and running outside sandbox was declined).

### Security Highlights
- `rawBody: true` enabled for exact HMAC-SHA256 webhook byte verification.
- `timingSafeEqual` prevents signature timing attacks.
- `RAZORPAY_KEY_SECRET` & `RAZORPAY_WEBHOOK_SECRET` stay strictly on the backend.
- Unit tests written: `apps/api/src/modules/payments/payments.service.spec.ts`.

---

## 17. Step 11 Update — Real-Time Delivery Tracking (Socket.IO + Google Maps Proxy)

> **Date:** 2026-12-26  
> **Code Status:** Implemented in `apps/api/src/modules/tracking`, `apps/admin_web/src/app/tracking/page.tsx`, and `AdminShell.tsx`  
> **Test Status:** **NOT EXECUTED HERE** (sandbox shell returned `Access is denied.` and running outside sandbox was declined).

### Security & Privacy Highlights
- Unauthenticated sockets disconnected immediately on handshake.
- Customers/restaurants/other riders strictly blocked from spoofing rider locations.
- Admin live overview shows approximate coords (~110m) and flags delayed deliveries (>45 mins).
- `GOOGLE_MAPS_SERVER_API_KEY` kept strictly on the backend; refuses to fake ETA when missing.
- Unit tests written: `tracking.service.spec.ts`.

---

## 18. Step 12 Update — Complete Mess, Tiffin & Meal Subscription Marketplace

> **Date:** 2026-12-26  
> **Code Status:** Implemented in `apps/api/src/modules/subscriptions` + `packages/db/prisma/schema.prisma` (now 45 tables)  
> **Test Status:** **NOT EXECUTED HERE** (sandbox shell returned `Access is denied.` and running outside sandbox was declined).

### Unit Tests Written
- `apps/api/src/modules/subscriptions/subscriptions.service.spec.ts` (payment activation gate, duplicate skip check, server-time cutoff enforcement, maxPauseDays enforcement).

---

## 19. Step 13 Update — Notifications Preferences, Referrals, Reward Credits & Marketing

> **Date:** 2026-12-26  
> **Code Status:** Implemented in `apps/api/src/modules/loyalty`, upgraded `notifications`, `apps/admin_web/src/app/marketing/page.tsx`, and `packages/db/prisma/schema.prisma` (now 50 tables)  
> **Test Status:** **NOT EXECUTED HERE** (sandbox shell returned `Access is denied.` and running outside sandbox was declined).

### Unit Tests Written
- `apps/api/src/modules/loyalty/loyalty.service.spec.ts` (self-referral blocked, duplicate referral blocked, idempotent reward credits).

---

## 20. Step 14 Update — Ratings, Reviews, Support Tickets & Moderation

> **Date:** 2026-12-26  
> **Code Status:** Implemented in `apps/api/src/modules/reviews`, `apps/api/src/modules/support`, and `packages/db/prisma/schema.prisma` (now 53 tables)  
> **Test Status:** **NOT EXECUTED HERE** (sandbox shell returned `Access is denied.` and running outside sandbox was declined).

### Unit Tests Written
- `reviews.service.spec.ts` (blocks undelivered reviews, blocks duplicate reviews, blocks cross-partner replies)
- `support.service.spec.ts` (hides internal notes from customers, blocks unrelated users from viewing tickets)

---

## 21. Step 15 Update — QA Audit, Security Fixes & Release Readiness Reports

> **Date:** 2026-12-26  
> **Real Bugs Caught & Fixed:** `BUG-001` (CRITICAL — missing `deliveryOtp` generation on order creation), `BUG-002` (HIGH — missing `@IsDefined()` on `UpsertSettingDto.value`), `BUG-003` (HIGH — WebSocket CORS wildcard `origin: true`), `BUG-004` (MEDIUM — missing `@ValidateNested` on `CreateCustomizationGroupDto.options`).  
> **Reports Created:** `QA_TEST_REPORT.md`, `BUG_TRACKER.md`, `SECURITY_AUDIT.md`, `PERFORMANCE_REPORT.md`, `RELEASE_READINESS.md`.  
> **Overall Release Verdict:** **Not production-ready yet** — awaiting runtime migrations, automated test runs, cloud keys, and 2-device E2E QA.

---

## 22. Step 16 Update — Production Deployment Infrastructure, CI/CD & Operational Guides

> **Date:** 2026-12-26  
> **Code / Config Status:** Created `.env.production.example`, production multi-stage `Dockerfile`s (`apps/api/Dockerfile`, `apps/admin_web/Dockerfile`), GitHub Actions CI (`ci.yml`) & manual-approval production deploy workflow (`deploy-production.yml`), plus all 7 deployment/DR docs.  
> **Live Deployment Status:** **NOT DEPLOYED YET** — no paid services purchased, no domains bought, no apps published, awaiting your local test execution & cloud account approval.

---

## 23. Step 17 Update — India-Specific Legal, Business Registration & Compliance Framework (Indore, MP)

> **Date:** 2026-12-26  
> **Status:** Draft framework, compliance schema additions, and Admin `/compliance` UI created. **No legal filings, registrations, payments, or live compliance certifications made.**  
> **Test / Migration Status:** **NOT EXECUTED HERE** (previous sandbox terminal commands returned `Access is denied.` and running `node -v` outside the sandbox was declined). Pending your PowerShell Prisma migration & build checks.

### Deliverables Completed
- **Database Schema (`packages/db/prisma/schema.prisma`, now 54 tables):** Added `fssaiExpiryDate` and `fssaiVerified` on `RestaurantPartner`, plus `ConsentRecord` (`consent_records`).
- **Admin Compliance Dashboard:** Created `apps/admin_web/src/app/compliance/page.tsx` and added `Compliance` navigation link in `apps/admin_web/src/components/AdminShell.tsx`.
- **15 Draft Legal & Compliance Documents (`docs/legal/`):**
  - `BUSINESS_STRUCTURE_COMPARISON.md`, `BUSINESS_REGISTRATION_CHECKLIST.md`, `FSSAI_COMPLIANCE.md`, `GST_TAX_COMPLIANCE.md`
  - `RESTAURANT_PARTNER_AGREEMENT.md` (covers Restaurants, Mess, Tiffin, Cloud & Home Kitchens), `DELIVERY_PARTNER_AGREEMENT.md`, `CUSTOMER_TERMS.md`, `PRIVACY_POLICY.md`, `REFUND_POLICY.md`, `SUBSCRIPTION_TERMS.md`, `COUPON_AND_REFERRAL_TERMS.md`, `COMMISSION_AND_SETTLEMENT_POLICY.md`
  - `GRIEVANCE_POLICY.md`, `DATA_RETENTION_POLICY.md`, `LEGAL_REVIEW_CHECKLIST.md`
- **Verified Official Sources (Checked 2026-12-26):** FSSAI/FoSCoS, CBIC/GST, MeitY DPDP Rules 2025 (`G.S.R. 846(E)`), Consumer Protection (E-Commerce) Rules 2020 (Rule 4), MP Shops & Establishments portal (`labour.mponline.gov.in`).
- **Mandatory Next Gate:** Qualified Indian Advocate + Chartered Accountant review, Prisma migration & full automated test run, and founder approval before Step 18.

---

## 24. Step 18 Update — Indore Pilot Launch & Operations System

> **Date:** 2026-12-26  
> **Code / Docs Status:** Implemented Prisma models (now **59 tables**), NestJS `PilotModule`, unit test spec (`pilot.service.spec.ts`), Next.js Admin `/pilot` dashboard, and all 9 SOP/pilot docs in `docs/pilot/`.  
> **Live Launch Status:** **NOT LAUNCHED** — operating mode defaults to `INTERNAL_TESTING` behind an 11-item launch readiness gate. No ads spent, no outreach sent, no fake accounts/orders created.  
> **Test / Migration Status:** **NOT EXECUTED HERE** (sandbox shell previously returned `Access is denied.` and running `node -v` outside the sandbox was declined). Pending your PowerShell Prisma migration, Jest & build run.

---

## 25. Step 19 Update — Marketing, Branding, QR, SEO Website & Growth Strategy

> **Date:** 2026-12-26  
> **Code / Docs Status:** Added `MarketingCampaign` & `RestaurantQrCode` models (now **61 tables**), `GrowthService` / `GrowthController` / `growth.service.spec.ts` inside existing `LoyaltyModule`, upgraded Admin `/marketing` (4 tabs), created public SEO Next.js website `apps/web/` (incl. `sitemap.ts`, `robots.ts`, JSON-LD, and supported-only zone pages `/indore/vijay-nagar`, `/indore/bhawarkua`), and created all 10 docs in `docs/growth/`.  
> **Spend / Publish Status:** **ZERO ads spent, ZERO campaigns published automatically, ZERO fake data.** Paid campaigns require explicit admin approval before becoming `ACTIVE`.  
> **Test / Migration Status:** **NOT EXECUTED HERE** (previous sandbox terminal commands returned `Access is denied.` and running `node -v` outside the sandbox was declined). Pending your PowerShell verification.

---

## 26. Step 20 Update — Intelligence, Multi-City, Scoped Admin RBAC & Final Project Review

> **Date:** 2026-12-26  
> **Code / Docs Status:** Added `City`, `AdminRoleAssignment`, and `SearchEvent` models (now **64 PostgreSQL tables**), NestJS `IntelligenceModule` (consent-first recommendations, Levenshtein smart search, fresh-GPS delivery allocation scorer, BI + clearly labeled `ESTIMATE_ONLY` forecast, restaurant insights, multi-city, 7-role admin hierarchy), unit spec (`intelligence.service.spec.ts`), Admin `/intelligence` dashboard (5 tabs), and all 10 docs in `docs/scale/`.  
> **Production / National-Scale Verdict:** **CODE-COMPLETE PRE-ALPHA — NOT production-ready or national-scale verified yet.** Requires local migrations/tests/builds, real cloud integrations, Advocate & CA sign-off, and proven Indore pilot unit economics before expanding to other cities.  
> **Test / Migration Status:** **NOT EXECUTED HERE** (previous sandbox terminal commands returned `Access is denied.` and running `node -v` outside the sandbox was declined).

---

## 27. Step 22 Update — Error Fixes & Project Stabilization

> **Date:** 2026-12-26  
> **Fixes Applied:**
> - **IDOR Security Fix (CRITICAL):** `GET /v1/intelligence/restaurants/:restaurantId/insights` now verifies `partner.userId === requester.id` for `RESTAURANT_PARTNER`, strips `partner` (`userId`) from responses, and includes a unit test asserting `ForbiddenException`.
> - **Admin Web Session Stability:** Added automatic JWT refresh-token rotation + 401 redirect to `/login` in `apps/admin_web/src/lib/api.ts`, saved `refreshToken` on login, and added best-effort `/auth/logout` call in `AdminShell.tsx`.
> - **Responsive Navigation Fixes:** Added mobile drawer toggle (`Menu`/`X`) in `AdminShell.tsx` and mobile horizontal nav bar + Explore CTA in `apps/web/src/app/layout.tsx`.
> - **CORS & Env Validation:** Updated default `CORS_ORIGINS` to `http://localhost:3000,http://localhost:3001` in `env.validation.ts` and `tracking.gateway.ts`; declared optional Maps/S3/Firebase/Redis env vars.
> - **Unhandled Error Fixes:** Added `try/catch` error banners in `compliance/page.tsx`, `marketing/page.tsx`, `intelligence/page.tsx`, and `pilot/page.tsx`.
> **Test / Git Push Status:** **NOT EXECUTED HERE** (terminal commands returned `Access is denied.`). Run the verification & `git push` commands in CMD/PowerShell before Step 23.

---

## 28. Step 23 Update — Database Integration Fixes & CRUD Verification Script

> **Date:** 2026-12-26  
> **Database Stack:** **PostgreSQL 16 + PostGIS + Prisma ORM 5.22** (`packages/db/prisma/schema.prisma`, **64 models**, reused — zero duplicate DB created).  
> **Real Bugs Fixed:**
> - **`MenuItem.price` → `MenuItem.basePrice`** mismatch fixed in `apps/api/src/modules/intelligence/intelligence.service.ts` (4 occurrences — would have broken `tsc` & runtime queries!).
> - Added Prisma error mappings (`P2003` FK violation → `400`, `P2000` too long → `400`, `PrismaClientInitializationError` → `503`) in `apps/api/src/common/filters/all-exceptions.filter.ts`.
> - Updated `.env.example` `CORS_ORIGINS` to include `http://localhost:3001`.
> - Updated dev-only `packages/db/prisma/seed.ts` to Indore (`Vijay Nagar` & `Bhawarkua`), approved sample `SubscriptionPlan` rows, and added dev-only `Customer` (+ `Address` + `Cart`) & `DeliveryPartner`.
> - Added `packages/db/prisma/verify-crud.ts` (`pnpm --filter @biteroute/db verify-crud`) to test real PostgreSQL CRUD + clean up automatically.  
> **Runtime / Migration Status:** **NOT EXECUTED HERE** (no Docker/PostgreSQL running on user PC yet + sandbox terminal returns `Access is denied.`). Pending live Postgres URL + `migrate:dev` + `verify-crud` before Step 24.

---

## 29. Step 24 Update — Complete Backend API Hardening & Global Category CRUD

> **Date:** 2026-12-26  
> **Reused:** All 21 existing NestJS modules under `apps/api/src/modules/` (zero duplicates, zero rebuilds).  
> **Enhancements & Fixes Applied:**
> - Added **Admin-only global category CRUD** (`POST /v1/categories`, `PATCH /v1/categories/:id`, `DELETE /v1/categories/:id` soft-deactivation) in `categories.controller.ts`.
> - Fixed missing **`isRemovedByAdmin: false`** filter and added `page`/`limit` pagination on `GET /v1/restaurants/search-foods`.
> - Added optional `page`/`limit` pagination and **`PATCH /v1/notifications/read-all`** in `notifications.controller.ts`.
> - Created concise verified endpoint reference: `docs/API_ENDPOINTS_STEP24.md`.  
> **Test Status:** **NOT EXECUTED HERE** (terminal commands returned `Access is denied.`). Pending live Postgres + Node 22 LTS + `pnpm --filter @biteroute/api test` / `test:e2e`.

---

## 30. Step 25 Update — Customer App Integration Upgrades (`apps/customer_app`)

> **Date:** 2026-12-26  
> **Upgraded Existing Screens (Zero Rebuild / Zero Duplicates):**
> - **Repositories (`repositories.dart`):** Added `trackOrder`, `selectCodPayment`, `submitReview`, `markNotificationRead`, `markAllNotificationsRead`, `listMyTickets`, `createSupportTicket`, and caller-controlled `idempotencyKey` on `placeOrder`.
> - **Checkout (`cart_screen.dart`):** Added Delivery Instructions input, Payment Method selector (`RAZORPAY` vs `COD` — zero fake payment success!), and persistent `_checkoutIdempotencyKey` preventing duplicate submissions.
> - **Orders & Tracking (`orders_screens.dart`):** Replaced hardcoded `0.25` bar with real 8-step order lifecycle timeline + `Refresh` calling `GET /orders/:id/track`, Delivery OTP handover display, rider name display (when assigned), `DELIVERED`-only `Rate & Review` modal (`POST /reviews`), and `try/catch` error guard on Reorder.
> - **Notifications & Support (`profile_screens.dart`):** Added `Mark all read` + tap-to-mark-read, and replaced static `SupportScreen` placeholder with live ticket listing & creation (`GET /support/tickets/my`, `POST /support/tickets`).
> - **Models (`models.dart`):** Added `FAILED_DELIVERY` to `OrderModel.isActive` exclusion list.  
> **Test Status:** **NOT EXECUTED HERE** (no Flutter runtime/sandbox access). Pending `flutter analyze`, `flutter test`, and live backend E2E verification.

---

## 31. Step 26 Update — Restaurant Partner App Upgrades (`apps/restaurant_app`)

> **Date:** 2026-12-26  
> **Upgraded Existing App (Zero Rebuild / Zero Duplicates):**
> - **Responsive Dashboard (`dashboard_screen.dart`):** KPI grid adapts 2/3/4 columns via `LayoutBuilder` (mobile/tablet/desktop) + added `Reviews & Insights` shortcut.
> - **Order Queue (`partner_orders_screen.dart`):** Added live `New (N)` badge on tab header and included `FAILED_DELIVERY` & `REFUNDED` in the `Done` tab.
> - **Reviews & Insights (`partner_reviews_screen.dart`, route `/reviews`):** Displays real best-sellers, repeat customers, actionable tips (`GET /intelligence/restaurants/:id/insights`), customer reviews (`GET /reviews/restaurant/:id`), and partner reply modal (`POST /reviews/:id/reply`).
> - **Account Security (`partner_profile_screen.dart`):** Added `Change Password` dialog (`POST /users/change-password`).
> - Fixed tiny doc typo in `docs/API_ENDPOINTS_STEP24.md` (`/customer/register` → `/register`).  
> **Test Status:** **NOT EXECUTED HERE** (sandbox terminal returns `Access is denied.`). Pending `flutter analyze`, `flutter test`, and live backend E2E check.

---

## 32. Step 27 Update — Delivery Partner App Upgrades (`apps/delivery_app`)

> **Date:** 2026-12-26  
> **Upgraded Existing App (Zero Rebuild / Zero Duplicates):**
> - **Safe Maps Guard (`active_delivery_screen.dart`):** Blocks launching Google Maps to `(0, 0)` when coordinates are missing and handles `launchUrl` failures cleanly.
> - **Notifications & Support (`rider_support_notifications_screens.dart`, routes `/notifications` & `/support`):** Real notification history + mark-read/mark-all-read (`GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`) and live rider support tickets (`GET /support/tickets/my`, `POST /support/tickets` for delivery/customer/restaurant/payout issues).
> - **Profile Safety & Security (`rider_profile_screen.dart`):** Wrapped location-consent toggle in `try/catch`, added `Change Password` dialog (`POST /users/change-password`), and linked Notifications & Help/Support.
> - **Dashboard (`rider_dashboard_screen.dart`):** Added notifications bell icon.  
> **Test Status:** **NOT EXECUTED HERE** (sandbox terminal returns `Access is denied.`). Pending `flutter analyze`, `flutter test`, and 2-device live GPS E2E test.

---

## 33. Step 28 Update — Super Admin Dashboard Hardening (`apps/admin_web`)

> **Date:** 2026-12-26  
> **Upgraded Existing Pages (Zero Rebuild / Zero Duplicates):**
> - **Orders (`orders/page.tsx`):** Added search by Order # / Customer / Restaurant, status filter dropdown, **CSV export**, and `try/catch` error banner.
> - **Categories & Content (`content/page.tsx`):** Wired **Global Category CRUD** (`GET /categories?includeInactive=true`, `POST /categories`, `DELETE /categories/:id` deactivate with confirmation) alongside banners + error handling.
> - **Support & Review Moderation (`support/page.tsx`):** Added **Reported Reviews Moderation** table (`GET /reviews/admin/reports`, `PATCH /reviews/admin/:reviewId/moderate` hide/restore with confirmation) + error handling.
> - **Settings & Security (`settings/page.tsx`):** Added **Change Admin Password** (`POST /users/change-password`, min 12 chars), **Audit Log CSV export**, and error handling.  
> **Test Status:** **NOT EXECUTED HERE** (sandbox terminal returns `Access is denied.`). Pending `pnpm --filter @biteroute/admin-web typecheck && build` + live Postgres QA.

---

## 34. Step 29 Update — Razorpay Payment Gateway Hardening

> **Date:** 2026-12-26  
> **Reused:** Existing `PaymentsModule` (`apps/api/src/modules/payments/`), `payments` / `refunds` / `webhook_events` tables, and Admin `/payments`.  
> **Critical Fixes & Upgrades:**
> - **Over-Refund Prevention (`payments.service.ts`):** Aggregates `INITIATED` + `PROCESSED` refunds before allowing partial/full refunds (blocks refunding > remaining balance!).
> - **Duplicate Payment Order Guard:** Reuses an existing `PENDING` Razorpay order matching the exact amount instead of spawning duplicates on interrupted retries.
> - **Out-of-Order Safety:** `markPaymentCapturedTransactional` only advances `PENDING_PAYMENT` → `PLACED` (never overwrites `ACCEPTED`/`PREPARING`/`DELIVERED`).
> - **Webhook Lifecycle:** Added `refund.failed` handling and auto-marks `payment.status = REFUNDED` once processed refunds cover the full captured amount.
> - **Tests & Admin UI:** Added over-refund unit test in `payments.service.spec.ts`; added partial refund prompt, error handling & CSV export in `apps/admin_web/src/app/payments/page.tsx`.
> - **Docs:** Created `docs/RAZORPAY_SETUP_GUIDE.md`.  
> **Live Status:** **TEST MODE READY (NOT executed here)** — no fake credentials or live switches made.

---

## 35. Step 30 Update — Live Order Tracking & GPS Hardening

> **Date:** 2026-12-26  
> **Reused:** Existing `TrackingModule` (`Socket.IO` + Google Maps Directions proxy), `orders.controller.ts` (`/track`), Customer `OrderDetailScreen`, Rider `ActiveDeliveryScreen`, and Admin `/tracking`.  
> **Fixes & Upgrades:**
> - **NaN / `(0,0)` GPS Validation Fix (`tracking.service.ts`):** Rejects non-finite (`NaN`, `Infinity`) and null-island `(0, 0)` coordinates + unit test in `tracking.service.spec.ts`.
> - **Admin Stale-GPS Detection (`tracking.service.ts`, `tracking/page.tsx`):** Added `lastLocationAgeMins` & `isGpsStale` (>10 min or `null`) + `STALE GPS` warning badge alongside ~110m approx coords.
> - **Customer Honest GPS Timestamp (`orders_screens.dart`):** Displays real `lastLocationAt` timestamp or *"Live GPS awaiting rider update."* — zero fabricated pins.
> - **Docs:** Created `docs/GOOGLE_MAPS_SETUP_GUIDE.md`.  
> **Live Status:** **Backend & UI Tracking Logic Complete (Pre-Alpha) — NOT runtime-verified here.** Native `google_maps_flutter`, `socket_io_client`, and background GPS service require Android/iOS setup + restricted Google Maps keys.

---

## 36. Step 31 Update — Security Sweep, Order Leak Fix & Pre-Launch Report

> **Date:** 2026-12-26  
> **New Security Fixes Applied (`orders.controller.ts`):**
> - Replaced `deliveryAssignment: true` in `GET /v1/orders/:id` with strict `select` so internal `pickupOtp` & `rejectedByPartnerIds` are **never leaked** to customers.
> - Converted `POST /v1/orders/:id/cancel` to an **atomic conditional `updateMany`** preventing concurrent status race conditions.
> **Static Audit Report Created:** `docs/STEP31_SECURITY_PERF_E2E_REPORT.md` (10 cumulative bugs fixed across Steps 22–31, honest unexecuted test matrix, 7 mandatory pre-launch blockers).  
> **Verdict:** **NOT Production-Ready Yet (Hardened Pre-Alpha)** — pending Node 22 LTS, PostgreSQL, live Jest/E2E/Flutter runs, external SDK wiring, and Advocate/CA review.

---

## 37. Step 32 Update — Production Deployment Hardening & Launch Runbook

> **Date:** 2026-12-26  
> **Live Deployment Status:** **NOT DEPLOYED PUBLICLY YET** — zero paid resources purchased, zero domains bought, zero live payment activation, zero app store submissions made.  
> **Real Deployment Bugs Fixed & Hardening Added:**
> - **`.gitignore`:** Explicitly added `.env.staging`, `.env.production`, `.env.test` (while keeping `!.env*.example`) to prevent accidental secret commits.
> - **`.env.staging.example`:** Created dedicated staging environment template (separate DB/Redis/S3/JWT/Firebase + Razorpay Test Mode).
> - **`.env.production.example`:** Added `https://biteroute.in,https://www.biteroute.in` to `CORS_ORIGINS`, kept Razorpay safely on `rzp_test_REPLACE_ME` until KYC + founder approval, and added `TRUST_PROXY`, `LOG_LEVEL`, `SMS_TEMPLATE_ID`, and `SENTRY_DSN`.
> - **`apps/api/src/main.ts`:** Bound to `0.0.0.0` (required for Docker/cloud health checks), enabled `trust proxy` in staging/production, and suppressed Swagger URL log in production.
> - **`apps/api/Dockerfile`:** Upgraded to `node:22-alpine`, added `openssl` (Prisma), and **fixed missing per-workspace `node_modules` copies** so pnpm workspace symlinks resolve cleanly at runtime.
> - **`apps/admin_web/Dockerfile` & `apps/web/Dockerfile`:** Upgraded Admin to `node:22-alpine` with `pnpm` start + `HEALTHCHECK`, and added missing `apps/web/Dockerfile`. Fixed deterministic `public/` copy in both.
> - **CI/CD (`ci.yml`, `deploy-production.yml`):** Upgraded Node `20` → `22` and added `apps/web` build + Docker smoke check (manual `DEPLOY-PRODUCTION` approval preserved).
> - **Runbook:** Created `docs/STEP32_PRODUCTION_LAUNCH_RUNBOOK.md` covering all 12 launch modules honestly.  
> **Test / Docker Build Status:** **NOT EXECUTED HERE** (sandbox terminal returns `Access is denied.`). Pending local Node 22 LTS + Docker/cloud execution.

---

## 38. Unified Grey Theme & Mockup-Aligned Branding Refresh

> **Date:** 2026-12-26  
> **Changes Applied (Zero Logic Broken / Zero Fake Prod Stats):**
> - **Custom Fork-in-`B` SVG Logo:** Created `apps/web/src/components/BiteRouteLogo.tsx` and applied it in `apps/web` header/footer plus `apps/admin_web` desktop/mobile sidebar & `/login`.
> - **Sleek Charcoal / Slate Grey Palette (`#374151` primary, `#1F2937` dark, `#18181B` sidebar/footer, `#F4F4F5` canvas):**
>   - `apps/web/`: updated `tailwind.config.ts`, `globals.css`, `layout.tsx`, `subscriptions/page.tsx`, `explore/page.tsx` (kept Pure Veg green indicator for Indian standard), and redesigned `page.tsx` to match the 4-platform showcase + Tiffin Subscription cards + Key Features grid (honestly labeled as UI preview with zero fake production numbers).
>   - `apps/admin_web/`: updated `tailwind.config.js`, `globals.css`, `AdminShell.tsx`, `login/page.tsx` (all 18 Admin routes restyled automatically).
>   - **3 Flutter Apps:** Updated `apps/customer_app/lib/core/theme/app_theme.dart`, `apps/restaurant_app/lib/core/theme/app_theme.dart`, and `apps/delivery_app/lib/core/theme/app_theme.dart` (Light & Dark themes).  
> **Runtime / Visual Check:** Restart `run.bat` locally and refresh `http://localhost:3001` to inspect the updated grey UI.
