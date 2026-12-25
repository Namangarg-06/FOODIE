# BiteRoute — Production Launch Checklist

> **Current Status:** All items below are **UNCHECKED** until executed and verified on real infrastructure.

## QA & Build Gates
- [ ] All `BUG-001` through `BUG-007` retested & closed in `BUG_TRACKER.md`
- [ ] GitHub Actions `ci.yml` passing green on `main`
- [ ] `prisma migrate deploy` applied cleanly on staging & production DB (backup taken first!)
- [ ] Dev seed data NOT present in production DB
- [ ] `create-admin` executed with unique 16+ char password

## Security & Secrets
- [ ] Unique 64-char `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` in Secret Manager
- [ ] Strict HTTPS & `CORS_ORIGINS=https://admin.biteroute.in`
- [ ] Restricted Google Maps keys (IP / SHA-1 / Bundle ID / HTTP referrer)
- [ ] Private KYC bucket (`isPrivate: true`) verified unreachable publicly
- [ ] `pnpm audit` checked for critical vulnerabilities

## Integrations
- [ ] Razorpay **Live** KYC approved, webhook URL registered (`https://api.biteroute.in/v1/payments/webhooks/razorpay`) & test ₹1 live refund verified
- [ ] Firebase (FCM) credentials configured & push delivery verified on physical Android/iOS
- [ ] DLT-approved SMS OTP template configured (India)
- [ ] Production SMTP email verified (SPF, DKIM, DMARC DNS records)

## Operations, Monitoring & Backups
- [ ] Uptime monitor alerting on `/v1/health` and `/v1/health/ready`
- [ ] Sentry DSN configured for API & Admin Web
- [ ] Nightly encrypted DB backup & restore drill verified
- [ ] Terms of Service, Privacy Policy & Google Play Data Safety / Background Location declaration approved
