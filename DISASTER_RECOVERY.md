# BiteRoute — Disaster Recovery & Incident Runbook

| Scenario | Target RTO | Target RPO | Recovery Procedure |
| :--- | :--- | :--- | :--- |
| **API container crash** | < 5 min | 0 | Auto-restart by container host; inspect logs & Sentry; roll back to previous Docker tag |
| **Bad migration / DB corruption** | < 60 min | ≤ 24h (or ≤ 5 min w/ PITR) | Put API in maintenance mode → restore latest verified backup to fresh DB → verify row counts → swap `DATABASE_URL` |
| **Razorpay webhook outage** | < 30 min | 0 | Razorpay retries failed webhooks; reconcile any pending payments via `webhook_events` & Razorpay dashboard |
| **Leaked API key / JWT secret** | < 15 min | — | Rotate compromised secret immediately in Secret Manager → redeploy API (forces re-login if JWT secret rotated) |
| **Region outage (`ap-south-1`)** | 2–4 hrs | ≤ 24h | Restore private cross-region backup into standby region & update Cloudflare DNS |

### Post-Incident Rules
1. Never delete audit logs (`admin_audit_logs`, `order_events`, `webhook_events`).
2. Record root cause, timeline, and preventive action in a post-mortem document.
