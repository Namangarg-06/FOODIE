# BiteRoute — Milestone-by-Milestone Development Roadmap

> **Golden Rule:** We complete **one milestone at a time**. At the end of each milestone, we run tests, verify real results, update `DEVELOPMENT_PROGRESS.md`, and wait for **your explicit approval** before moving on.

---

## Milestone Overview

| Milestone | Focus | Key Output |
| :--- | :--- | :--- |
| **M0** | Environment Check & Tool Setup | Verified Windows tools + Git/GitHub initialized |
| **M1** | Project Foundation & Documentation *(current)* | Monorepo structure + all 6 architecture/plan docs |
| **M2** | Local Infrastructure + NestJS API Skeleton | Running Docker services + `/v1/health`, `/v1/ready`, Swagger UI |
| **M3** | Database Schema, Seed Data & Auth/RBAC | Prisma migrations on PostgreSQL+PostGIS + JWT Auth for all 4 roles |
| **M4** | Shared Flutter Core + Discovery & Menu APIs | `packages/flutter_core` + geo-discovery, search, filters & menus |
| **M5** | Customer App (Flutter) — Browse & Discovery | Real screens talking to `apps/api`: login, home, search, vendor menu |
| **M6** | Cart, Coupons, Checkout & Razorpay (Test Mode) | End-to-end test payment + signed webhook verification |
| **M7** | Restaurant / Business Partner App (Flutter) | Partner onboarding, menu CRUD, live incoming orders (Socket.IO) |
| **M8** | Delivery Partner App (Flutter) + Google Maps | Rider onboarding, online toggle, auto-dispatch, live GPS map tracking & OTP |
| **M9** | Mess & Tiffin Meal Subscriptions | Weekly/monthly plans, daily menus, pause/resume/skip + scheduled jobs |
| **M10** | Reviews, FCM Push Notifications & Support | Verified ratings, real push alerts on devices, support ticket threads |
| **M11** | Admin Web Dashboard (Next.js) | Full control panel, live orders map, KYC approvals, coupons, ledger & support |
| **M12** | End-to-End Testing, Security Audit & Launch Prep | Automated E2E tests, GitHub Actions CI, security checklist & deploy guide |

---

## Detailed Milestone Breakdown & Verification Gates

### M0 — Environment Inspection, Missing Software & Git/GitHub
- Run version checks (`node`, `npm`, `pnpm`, `git`, `flutter`, `dart`, `flutter doctor -v`, `docker`, `java`).
- Install any missing software step by step.
- Initialize Git repo, configure user name/email, make first clean commit, connect to private GitHub repo.
- **Test Gate:** Paste clean version output + `git status` + `git log -1`.

### M1 — Project Foundation, Monorepo & Documentation *(Current Milestone)*
- Monorepo folder structure for all 4 apps, backend, and shared packages.
- All 6 docs: `PROJECT_PLAN.md`, `SYSTEM_ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `API_DOCUMENTATION.md`, `DEVELOPMENT_ROADMAP.md`, `DEVELOPMENT_PROGRESS.md`.
- Updated `.gitignore`, `.env.example`, `package.json`, `pnpm-workspace.yaml`, `README.md`, and `docs/SETUP_GUIDE.md`.
- **Approval Gate:** User reviews docs and approves moving to M0 verification / M2 coding.

### M2 — Local Infrastructure & NestJS API Foundation
- Start `infra/docker-compose.yml` (PostgreSQL 16 + PostGIS, Redis 7, MinIO, Mailpit).
- Initialize `apps/api` (NestJS + TypeScript + Swagger + Helmet + Pino logger + env validation).
- Add `/v1/health` and `/v1/ready` endpoints.
- **Test Gate:** `pnpm infra:ps` healthy; `GET /v1/health` and `GET /v1/ready` return `200 OK`; Swagger loads at `/docs`; unit test passes.

### M3 — PostgreSQL Schema (Prisma), Dev Seed Data & Auth/RBAC
- Implement `packages/db/prisma/schema.prisma` from `DATABASE_DESIGN.md` with PostGIS extension enabled.
- Run first migration + clearly labeled dev seed script (sample admin, test customer, test vendors including Mess/Tiffin, sample menus).
- Build `AuthModule` + `UsersModule` + `AddressesModule` (password hashing, JWT access + rotating refresh tokens, RBAC guards).
- **Test Gate:** Migration applies cleanly; seed runs twice idempotently; auth integration tests verify login, refresh, logout, and RBAC blocking wrong roles (`403`).

### M4 — Vendor Discovery, Search & Menu APIs + `packages/flutter_core`
- Build `VendorsModule`, `MenusModule`, `SearchModule`, and S3/MinIO file upload helper.
- PostGIS radius queries (`vendorType` including `MESS` & `TIFFIN`, `pureVeg`, `minRating`, `isOpen`, `hasSubscriptions`).
- Create `packages/flutter_core` (original BiteRoute brand theme, Dio API client with JWT refresh interceptor, Socket.IO helper, Dart models).
- **Test Gate:** API tests verify geo-radius filtering, pagination, and search; `dart analyze` and unit tests pass inside `packages/flutter_core`.

### M5 — Customer Mobile App (Flutter) — Core Discovery & Auth
- Initialize `apps/customer_app` connected to `packages/flutter_core`.
- Screens: Splash, Onboarding, Login/Register, Saved Address Picker (Google Maps), Home Feed (Restaurants, Cafes, Hotels, Cloud Kitchens, Mess & Tiffin tabs), Search & Filters, Vendor Detail & Menu (with variants/add-ons).
- **Test Gate:** Runs cleanly on Android emulator or real phone; `flutter analyze` + widget tests pass; live data loads from local `apps/api`.

### M6 — Cart, Coupons, Checkout & Razorpay (Test Mode)
- Build `CartModule`, `CouponsModule`, `OrdersModule`, `PaymentsModule` (with Razorpay Test Mode & signed webhook handler).
- Add Cart, Coupon picker, Bill Breakdown, and Razorpay Checkout screens to `apps/customer_app`.
- **Test Gate:** Server rejects tampered prices; duplicate `Idempotency-Key` returns same order; valid/invalid Razorpay webhook signatures verified by automated tests; full test-mode payment completes end to end.

### M7 — Restaurant / Business Partner App (Flutter)
- Build `PartnerModule` endpoints + Socket.IO `order.new` alerts.
- Initialize `apps/restaurant_app`: Registration & KYC upload, Store Open/Close toggle, Menu/Variant/Add-on CRUD, Live Incoming Orders (Accept/Reject/Preparing/Ready), Earnings view.
- **Test Gate:** Place test order in Customer App → instant alert appears in Restaurant App → Restaurant accepts → Customer App status updates live!

### M8 — Delivery Partner App (Flutter) + Google Maps Live Tracking
- Build `DeliveryModule`, `DispatchService` (BullMQ + Redis Geo nearest-rider search), and live Socket.IO GPS relay.
- Initialize `apps/delivery_app`: Registration & KYC, Online/Offline toggle, Offer countdown card, Atomic Accept/Reject, Google Maps route directions, live GPS streaming, drop-off OTP confirmation, Earnings history.
- Upgrade `apps/customer_app` order tracking screen with live moving rider pin on Google Maps.
- **Test Gate:** Two-rider concurrency test confirms only 1 rider can accept an offer; live GPS marker moves on Customer map; wrong OTP rejected, right OTP marks `DELIVERED`.

### M9 — Mess & Tiffin Meal Subscriptions
- Build `SubscriptionsModule` + daily scheduled meal job (`BullMQ` cron).
- Partner app screens: Create weekly/monthly plans, publish daily Breakfast/Lunch/Dinner menus, view **today's exact meal count** (excluding skipped & paused).
- Customer app screens: Browse Mess/Tiffin plans, view daily menus, subscribe (Razorpay Test Mode), calendar view, **Pause**, **Resume**, and **Skip meal** with cutoff enforcement.
- **Test Gate:** Unit + integration tests prove cutoff enforcement, max skip limits, pause range updates, and accurate kitchen counts.

### M10 — Reviews, Firebase Cloud Messaging (FCM) & Customer Support
- Build `ReviewsModule`, `NotificationsModule` (FCM Admin SDK), and `SupportModule`.
- Wire FCM push tokens & notification deep-links in all 3 Flutter apps.
- Add ratings/reviews UI and support ticket chat UI.
- **Test Gate:** Only `DELIVERED` orders can be reviewed; real test push arrives on device/emulator; support ticket replies persist end to end.

### M11 — Admin Web Dashboard (Next.js)
- Initialize `apps/admin_web` with secure Admin login & RBAC.
- Pages: KPI Dashboard, Vendor & Rider KYC Approval Queues, Users Directory, Live Orders Map (Google Maps), Subscriptions Monitor, Coupons Manager, Payout Ledger, Support Inbox, Audit Logs, Platform Settings.
- **Test Gate:** Non-admin JWT rejected; approving a vendor triggers audit log + FCM alert; Next.js production build & lint pass.

### M12 — Testing, Security Audit, CI/CD & Production Blueprint
- Full API integration tests + key Flutter/Next.js E2E smoke tests.
- GitHub Actions CI workflow (lint, typecheck, test, build on every PR).
- Security review checklist (OWASP Top 10, key restrictions, HTTPS, rate limits, backups).
- Deployment guide (cloud PostgreSQL/PostGIS, Redis, S3/R2, Dockerized NestJS, Next.js hosting, Flutter Play Store/App Store release builds).
- **Test Gate:** All automated suites green & user signs off launch readiness checklist.

---

## Beginner Git Workflow We Will Follow

- `main` branch = always clean and working.
- Each milestone gets a small branch, e.g. `feat/m2-api-skeleton`.
- Commit messages describe *what* changed clearly, e.g. `feat(api): add health and ready endpoints`.
- Push to GitHub after every milestone so your work is backed up safely!
