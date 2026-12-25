# BiteRoute — Security Audit (Step 15 Static Review)

> **Scope:** Static code inspection across `apps/api`, `packages/db`, `apps/admin_web`, and all 3 Flutter apps. Dynamic penetration testing has **not** yet been run against a live server.

| Area | Status | Notes |
| :--- | :--- | :--- |
| **Password Hashing** | PASS (static) | `bcryptjs` cost factor 12; `passwordHash` excluded from all API responses |
| **JWT & Sessions** | PASS (static) | 15m access JWT + opaque SHA-256 hashed rotating refresh tokens; session list/revoke; all sessions revoked on password reset/change |
| **Role-Based Access Control (RBAC)** | PASS (static) | Global `JwtAuthGuard` (deny-by-default) + `RolesGuard`; `@Public()` only on explicit public routes; no public admin signup |
| **IDOR / Ownership Protection** | PASS (static) | Checked in `Addresses`, `Partner`, `Delivery`, `Orders`, `Reviews`, `Support`, and `Tracking` services |
| **SQL Injection** | PASS (static) | All DB access uses parameterized Prisma ORM queries (`$queryRaw` only uses static `SELECT 1`) |
| **XSS Protection** | PASS (static) | React/Next.js auto-escaping; Helmet security headers enabled on NestJS |
| **Payment & Webhook Signatures** | PASS (static) | `rawBody: true` enabled; timing-safe `crypto.timingSafeEqual` HMAC-SHA256 verification; `webhook_events` idempotency; `RAZORPAY_KEY_SECRET` strictly backend-only |
| **WebSocket Security** | FIXED (**BUG-003**) | JWT verified on handshake; room access verified in DB; CORS restricted to `CORS_ORIGINS`; customers blocked from spoofing rider GPS |
| **File Upload Validation** | PASS (static) | Strict MIME & size limits (5 MB images, 10 MB private KYC PDF/images); UUID object keys prevent path traversal; no raw blobs in PostgreSQL |
| **Rate Limiting** | PASS (static) | Global `ThrottlerGuard` (120/min) + stricter limits on Auth/OTP/Reset (`3–10/min`) + DB lockout after 5 failed logins |
| **Internal Notes & Private Data** | PASS (static) | Support `isInternalNote` stripped for non-admins; bank account numbers masked; `deliveryOtp` never exposed to riders; admin live tracking rounds coords to ~110m |
| **Secrets Hygiene** | PASS (static) | `.env`, Firebase service accounts, `google-services.json`, keystores all in `.gitignore`; `.env.example` contains placeholders only |
| **Pending External Security Setup** | OPEN | HTTPS/TLS termination, restricted Google Cloud API keys, production SMTP, SMS adapter, real S3 presigned URL signing, and automated dependency audit (`pnpm audit`) |
