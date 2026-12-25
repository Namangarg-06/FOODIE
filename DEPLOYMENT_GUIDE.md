# BiteRoute — Production Deployment Guide

> Follow these steps **only after** resolving Step 15 QA verification and getting passing tests on your machine.

---

## 1. Prerequisites
- Domain name (suggested: `biteroute.in`) configured on Cloudflare DNS with **Full (Strict) SSL**.
- Passing local `pnpm --filter @biteroute/api test`, `build`, and `flutter analyze`/`test`.
- Verified **backup** of PostgreSQL before running any production migration!

---

## 2. Deploy PostgreSQL & Run Safe Production Migrations
```bash
# Never run `prisma migrate dev` or `seed.ts` in production!
# Always run `prisma migrate deploy` against the production DATABASE_URL:
export DATABASE_URL="postgresql://USER:PASSWORD@PROD_HOST:5432/biteroute?sslmode=require"
pnpm --filter @biteroute/db generate
pnpm --filter @biteroute/db migrate:deploy
```

Create the initial production **ADMIN** account securely (no public signup route exists!):
```bash
ADMIN_FULL_NAME="Founder Admin" \
ADMIN_EMAIL="admin@biteroute.in" \
ADMIN_PASSWORD="GenerateStrongUniquePasswordHere!" \
pnpm --filter @biteroute/db create-admin
```

---

## 3. Deploy NestJS Backend (`apps/api`)
Build Docker image from monorepo root:
```bash
docker build -f apps/api/Dockerfile -t biteroute-api:v1 .
```
Configure all environment variables from [.env.production.example](.env.production.example) in your cloud host's Secret Manager. Verify:
- `GET https://api.biteroute.in/v1/health` → `200 OK`
- `GET https://api.biteroute.in/v1/health/ready` → `200 OK` (`database: "up"`)

---

## 4. Deploy Admin Web Dashboard (`apps/admin_web`)
- Connect repo to **Vercel** (Root Directory: `apps/admin_web`), OR deploy `apps/admin_web/Dockerfile`.
- Set:
  - `NEXT_PUBLIC_API_URL=https://api.biteroute.in/v1`
  - `NEXT_PUBLIC_WS_URL=https://api.biteroute.in`
- Attach custom domain `admin.biteroute.in` with HTTPS enforced.

---

## 5. Build Android App Bundles (AAB) for Google Play Internal Testing
> **Do NOT publish publicly without full QA and store review compliance.**

Run for each app (`customer_app`, `restaurant_app`, `delivery_app`):
```powershell
cd d:\Desktop\FOODIE\apps\customer_app
flutter create --platforms=android,ios --org com.biteroute.customer .
# Configure upload keystore in android/key.properties (GITIGNORED!)
flutter build appbundle --release --dart-define=API_BASE_URL=https://api.biteroute.in/v1
```
Output file: `build/app/outputs/bundle/release/app-release.aab`

Repeat with:
- `apps/restaurant_app` (`--org com.biteroute.partner`)
- `apps/delivery_app` (`--org com.biteroute.rider`) — ensure Play Console **background location declaration** & prominent in-app consent screen are ready before submitting!
