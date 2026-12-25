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
