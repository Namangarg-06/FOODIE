# BiteRoute — Advanced Security Architecture Review (Step 20)

> **Honest Status:** Architecture controls are implemented in code; **runtime penetration testing, `pnpm audit`, and production secrets setup remain pending** before live launch.

| Security Domain | Controls Implemented | Remaining Pre-Launch Gate |
| :--- | :--- | :--- |
| **Auth & RBAC** | `bcryptjs` cost 12, short-lived JWT + rotated refresh tokens, lockout (5 fails), `@Roles` + scoped `AdminRoleAssignment`, CLI-only admin creation | Confirm prod JWT secrets rotated & stored in secret manager |
| **API & Input** | Global `ValidationPipe({ whitelist, forbidNonWhitelisted })`, `@Throttle` rate limiting, WebSocket CORS allowlist (`BUG-003` fixed) | Run automated E2E auth/IDOR tests against live Postgres |
| **Payments & Webhooks** | `rawBody: true`, timing-safe `HMAC-SHA256`, idempotent `webhook_events`, Razorpay secret server-only | Complete Razorpay Test Mode + Live Mode sign-off |
| **Data & Privacy** | Masked bank numbers, `consent_records` (`PERSONALIZATION`, etc.), `isInternalNote` hidden from customers, 30-day GPS purge helper | Schedule automated purge cron + execute vendor DPAs (DPDP Rules 2025) |
| **Uploads & Storage** | UUID S3/MinIO keys, MIME/size validation, zero DB blobs, private KYC docs | Configure production private S3/R2 bucket policies |
| **Audit & Backups** | Immutable `admin_audit_logs` & `verification_history` | Enable encrypted private automated DB backups + restore drill |
