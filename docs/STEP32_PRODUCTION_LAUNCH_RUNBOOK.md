# BiteRoute — Step 32 Production Deployment & Public Launch Runbook

> **Strict Honesty Notice:** **BiteRoute is NOT deployed publicly yet.** No paid cloud servers, domains, SMS/email plans, live Razorpay mode, or app store developer accounts have been purchased or activated. Zero fake URLs or fabricated live checks are listed below.

---

## Module 1 — Separate Environments Matrix
| Environment | Template File | Purpose | Payments | Database |
| :--- | :--- | :--- | :--- | :--- |
| **Development** | `.env.example` | Local laptop (`localhost:4000`, `3000`, `3001`) | Razorpay Test (`rzp_test_*`) / COD | Local Docker Postgres 16 + PostGIS |
| **Testing / Staging** | `.env.staging.example` | Pre-launch QA on HTTPS staging URLs | Razorpay Test (`rzp_test_*`) ONLY | Separate managed staging DB |
| **Production** | `.env.production.example` | Public Indore launch | Starts on **Test Mode** until KYC + explicit founder approval | Separate managed production DB (`ap-south-1`) |

- `.gitignore` updated to explicitly block `.env.staging`, `.env.production`, `.env.test`, `*.jks`, `*.keystore`, `key.properties`, `google-services.json`, `GoogleService-Info.plist`, and `firebase-service-account*.json`.
- Generate separate 64+ char secrets for staging and production:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```

---

## Module 2 — Recommended Backend Hosting (Indore-First, Low-Cost)
- **Container image:** [apps/api/Dockerfile](../apps/api/Dockerfile) (fixed in Step 32: `node:22-alpine`, `openssl`, workspace `node_modules` symlinks, non-root `biteroute` user, `HEALTHCHECK` on `/v1/health`).
- **Reverse-proxy & binding:** [apps/api/src/main.ts](../apps/api/src/main.ts) binds `0.0.0.0:4000` and enables `trust proxy` in staging/production so rate limiting & logs see real client IPs behind HTTPS load balancers.
- **Recommended initial setup (NO purchases made yet):**
  - **NestJS API + Socket.IO:** **Render** (Singapore) or **Railway** (Starter) or **AWS ECS/EC2 (`ap-south-1` Mumbai)**. Supports WebSockets, auto-restart, HTTPS, and log streaming.
  - **Health checks:** Liveness `GET /v1/health` · Readiness (DB check) `GET /v1/health/ready`.
  - **Deployment gate:** [.github/workflows/deploy-production.yml](../.github/workflows/deploy-production.yml) requires manual `workflow_dispatch` + exact phrase `DEPLOY-PRODUCTION` + GitHub Environment reviewer approval.

---

## Module 3 — Production Database Deployment
- **Recommended host:** Managed **PostgreSQL 16 + PostGIS** in **`ap-south-1` (Mumbai)** (e.g., AWS RDS, Supabase, or Neon — ensure SSL `?sslmode=require`).
- **Exact migration rule (NEVER run `migrate dev` or `seed.ts` in production!):**
  ```bash
  # 1. Verify current status
  pnpm --filter @biteroute/db migrate:status

  # 2. Take a verified manual snapshot in your DB console first!
  # 3. Apply pending committed migrations
  pnpm --filter @biteroute/db migrate:deploy

  # 4. Create first Super Admin securely (NO public admin signup route!)
  pnpm --filter @biteroute/db create-admin
  ```
- **Least privilege:** Separate read/write app user from migration/admin owner account; restrict inbound firewall to API service IP/VPC only.
- **Backups & restore drill:** Enable automated daily snapshots + point-in-time recovery (PITR); test restoring a snapshot into a temporary staging DB before public launch and verify row counts + `/v1/health/ready`.

---

## Module 4 — Frontend & Interface Deployment Plan
| Interface | App Path | Recommended Host | Container / Build | Live URL Status |
| :--- | :--- | :--- | :--- | :--- |
| **Public Website & `/explore`** | `apps/web` | Vercel or Docker (`apps/web/Dockerfile`) | Port `3001` | **Not Deployed** |
| **Super Admin Dashboard** | `apps/admin_web` | Vercel or Docker (`apps/admin_web/Dockerfile`) | Port `3000` | **Not Deployed** |
| **Customer App** | `apps/customer_app` | Google Play Store / Apple App Store | Flutter (`android/` & `ios/` pending) | **Not Built / Not Published** |
| **Restaurant Partner App** | `apps/restaurant_app` | Google Play Store / Apple App Store | Flutter (`android/` & `ios/` pending) | **Not Built / Not Published** |
| **Delivery Partner App** | `apps/delivery_app` | Google Play Store / Apple App Store | Flutter (`android/` & `ios/` pending) | **Not Built / Not Published** |

> Build env vars (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`, `NEXT_PUBLIC_SITE_URL`) must point to HTTPS endpoints only — **never** place secrets in `NEXT_PUBLIC_*`.

---

## Module 5 — Recommended Domain Structure & SSL (No Domain Purchased)
Suggested domain: **`biteroute.in`** (verify availability & purchase only with founder approval):

| Hostname | Purpose | DNS Record Type | Target |
| :--- | :--- | :--- | :--- |
| `biteroute.in` / `www.biteroute.in` | Public SEO site & `/explore` | `A` / `CNAME` | Vercel / Web host |
| `admin.biteroute.in` | Super Admin Dashboard | `CNAME` | Vercel / Admin host |
| `api.biteroute.in` | NestJS REST API + Socket.IO | `CNAME` / `A` | Render / Railway / AWS LB |
| `media.biteroute.in` | Public food/logo images (CDN) | `CNAME` | Cloudflare R2 / CloudFront |
| `staging-api.biteroute.in` | Staging API | `CNAME` | Staging API host |
| `staging-admin.biteroute.in` | Staging Admin | `CNAME` | Staging Admin host |

- **SSL / HTTPS:** Use automatic TLS (Cloudflare Full Strict / Let's Encrypt / ACM), force HTTP → HTTPS redirect, and keep **KYC documents in a separate private bucket** (never on `media.biteroute.in`).

---

## Module 6 — Razorpay Live Configuration (Remains TEST MODE)
See full setup details in [RAZORPAY_SETUP_GUIDE.md](./RAZORPAY_SETUP_GUIDE.md).
- **Current status:** `.env.production.example` deliberately keeps `RAZORPAY_KEY_ID=rzp_test_REPLACE_ME`.
- **Do NOT switch to `rzp_live_*` until:**
  1. Business entity & bank account are verified in Razorpay KYC.
  2. Live website displays Step 17 reviewed Terms, Privacy, Refund & Cancellation policies.
  3. All Test Mode flows pass (capture, failed, cancelled, tampered signature, duplicate webhook, partial & full refund).
  4. Founder explicitly authorizes live payment activation.
- **Automated partner payouts** require separate **Razorpay Route / RazorpayX** approval.

---

## Module 7 — Google Maps & GPS Production Configuration
See [GOOGLE_MAPS_SETUP_GUIDE.md](./GOOGLE_MAPS_SETUP_GUIDE.md).
- **Server key (`GOOGLE_MAPS_SERVER_API_KEY`):** Restrict by **API host IP** and **Directions/Geocoding APIs only**.
- **Mobile keys:** Restrict by **Android package name + SHA-1** and **iOS bundle ID**, with daily quota + billing budget alerts (e.g., ₹2,000/month alert during pilot).
- **Code gap to complete before live map UI:** Add `google_maps_flutter`, `socket_io_client`, and background location config inside native `android/` & `ios/` folders.

---

## Module 8 — Email, SMS OTP & Push Notifications
- **Email OTPs (`verification-delivery.service.ts`):** Already sends real SMTP via `nodemailer` and refuses fake delivery in production (`503` if unconfigured). Replace Mailpit with **AWS SES (`ap-south-1`), Resend, or Postmark** and configure **SPF, DKIM, and DMARC** DNS records on `biteroute.in`.
- **SMS OTPs (India):** Register **DLT Entity + Sender ID + OTP Template** (mandatory under TRAI rules), then wire the **MSG91 / Twilio** HTTP adapter inside `apps/api/src/modules/auth/verification-delivery.service.ts` (currently throws `503` intentionally — zero fake OTPs).
- **Push Notifications (FCM):** Create Firebase project, keep service account JSON in cloud secret manager, wire `firebase-admin` in `NotificationsService` and `firebase_messaging` in all 3 Flutter apps.

---

## Module 9 — Mobile Application Release Preparation (Not Published)
Recommended unique package/bundle IDs (no store registrations submitted):
- Customer App: **`in.biteroute.customer`** (`apps/customer_app`)
- Restaurant Partner App: **`in.biteroute.partner`** (`apps/restaurant_app`)
- Delivery Partner App: **`in.biteroute.delivery`** (`apps/delivery_app`)

**Steps to execute locally once Flutter SDK + Android Studio/JDK 17 are installed:**
1. Initialize native folders inside each app (preserves `lib/` and `pubspec.yaml`):
   ```bash
   flutter create . --platforms=android,ios --org in.biteroute
   ```
2. Add app icons (`flutter_launcher_icons`), splash screens (`flutter_native_splash`), runtime permissions (Location, Notifications, Camera/Gallery), and `google-services.json` (gitignored).
3. Generate an upload keystore **once** and store it safely offline + backup (never commit to Git!):
   ```bash
   keytool -genkey -v -keystore biteroute-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
   ```
4. Configure `android/key.properties` (gitignored) and build signed release bundles:
   ```bash
   flutter build appbundle --release --dart-define=API_URL=https://api.biteroute.in/v1
   ```
5. **Store submission fees (require founder approval before paying):** Google Play Console (~US$25 one-time) · Apple Developer Program (~US$99/yr; requires macOS/Xcode or cloud Mac CI for iOS signing).

---

## Module 10 — Production Monitoring & Alerting Plan
- **Uptime:** Monitor `GET https://api.biteroute.in/v1/health/ready` every 1–5 min (UptimeRobot / BetterStack) with email/WhatsApp alert on 2 consecutive failures.
- **Errors & Performance:** Add Sentry (`SENTRY_DSN` placeholder added to staging & prod env templates) for API + Admin + Web + Flutter once Sentry project is created.
- **Database:** Track CPU, RAM, disk (>75% alert), active connections, slow queries (>500ms), and failed backups.
- **Payments & Security:** Alert on Razorpay webhook `5xx`/signature mismatches, repeated failed admin logins, and suspicious API `429`/`403` spikes via `audit_logs`.

---

## Module 11 — Post-Deployment Live Verification Checklist (Run Against Real HTTPS URLs)
- [ ] `https://api.biteroute.in/v1/health` & `/health/ready` return `200 ok` (`database: up`).
- [ ] `https://biteroute.in` & `/explore` load cleanly over HTTPS on mobile & desktop.
- [ ] `https://admin.biteroute.in/login` authenticates Admin; unauthenticated routes redirect to `/login`; CORS allows only approved domains.
- [ ] Full Test Mode E2E flow on live staging/prod URLs: Customer signup → Login → Address → Search → Menu → Cart → Coupon → Checkout → Razorpay Test payment → Restaurant accept & prepare → Rider assign & pickup → Live GPS → Delivery OTP → Completed → Review → Support ticket → Refund test.
- [ ] Admin dashboard KPIs, charts, compliance alerts, and CSV exports match PostgreSQL rows accurately.

---

## Module 12 — Operations, Recovery & Incident Response Summary
- **First Admin Access:** Create via `pnpm --filter @biteroute/db create-admin` (never share accounts; rotate passwords via Admin `/settings`).
- **Restaurant & Rider Onboarding:** Register via partner/rider app → Submit KYC/FSSAI docs → Admin verifies in `/compliance` & `/pilot` → Approved accounts appear in search / receive orders.
- **Customer Flow:** Browse verified restaurants/messes → Order with Test/Live payment or COD → Track status & share delivery OTP at handover → Rate/support.
- **Incident Severity Playbook:**
  - **P0 (API/DB down, payment double-charge, data breach):** Freeze deploys → Check `/v1/health/ready` & DB console → Roll back image or pause live checkout (`INTERNAL_TESTING` mode in `/pilot`) → Notify affected users & preserve logs.
  - **P1 (Webhook delays, GPS/maps outage, single-zone rider shortage):** Switch zone offline/delay notice, inspect `webhook_events` & `audit_logs`, trigger manual reconciliation.
  - **P2 (Minor UI glitch, CSV export issue):** Log ticket, fix in staging, deploy via manual approval workflow.
- **Known Remaining Blockers (Honest List):** See all 7 mandatory blockers in [STEP31_SECURITY_PERF_E2E_REPORT.md](./STEP31_SECURITY_PERF_E2E_REPORT.md) (`Node 22 LTS` + live Postgres, unexecuted tests, Razorpay/Maps/FCM/S3/SMS adapters, `@nestjs/schedule` cron jobs, scoped `AdminRoleAssignment` guard, Flutter `android/`+`ios/` + Subscriptions/DPDP UI, `pnpm audit` + Advocate/CA sign-off).
