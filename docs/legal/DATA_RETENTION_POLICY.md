# BiteRoute — Data Retention & Deletion Policy

> **DRAFT TEMPLATE — VERIFY ALL STATUTORY RETENTION PERIODS WITH A QUALIFIED INDIAN ADVOCATE & CHARTERED ACCOUNTANT.**  
> **Checked:** 2026-12-26 | **References:** DPDP Act, 2023 & Rules, 2025 · CGST Act · Income Tax Act · Companies Act

## 1. Guiding Principles
- BiteRoute retains personal data **only as long as necessary** for the stated purpose or to comply with applicable Indian statutory obligations (data minimization & storage limitation).
- Expired operational data (such as granular rider GPS history) is purged or anonymized on a defined schedule.
- Accounting, tax, refund, and audit records required by law are preserved separately with strict access controls even after a user requests account deletion.

## 2. Retention Schedule (Baseline — Verify Exact Years With CA & Counsel)
| Data / Table | Retention Period | Reason / Notes | Technical Mechanism |
| :--- | :--- | :--- | :--- |
| **Rider GPS History** (`rider_location_logs`) | **30 days** | Delivery dispute verification & ETA debugging; minimize tracking footprint | `TrackingService.purgeExpiredLocationLogs(30)` (schedule automated cron in production) |
| **OTP / Verification Codes** (`verification_codes`) | Delete/expire shortly after expiry (`[OTP_CLEANUP_DAYS]` days) | Security & anti-replay | TTL / scheduled cleanup |
| **Auth Sessions / Refresh Tokens** (`refresh_tokens`) | Revoked/expired tokens purged after `[TOKEN_CLEANUP_DAYS]` days | Session security | Scheduled cleanup |
| **Notifications & Device Tokens** | Inactive tokens removed on FCM failure; history `[NOTIF_RETENTION_DAYS]` days | Hygiene & user preference compliance | Cleanup job |
| **Orders, Payments, Refunds, Invoices, Settlements** | **Verify with CA** (Indian GST/Income Tax/Companies Act typically require **6–8 years** from end of relevant financial year) | Statutory tax, audit, chargeback & legal defense | Protected read-only archival |
| **Partner KYC & FSSAI Docs** (`partner_documents`, `verification_history`) | Active term + statutory audit period (**verify with Advocate/CA**) | FSSAI & marketplace verification proof | Private encrypted S3/MinIO object storage (never public) |
| **Support Tickets & Grievance Logs** | Resolution + statutory dispute/limitation period (**verify with Advocate**) | Consumer Protection Act / E-Commerce Rules compliance | `support_ticket_history` |
| **Admin Audit Logs** (`admin_audit_logs`) | Long-term immutable retention (**verify with CA/Advocate**) | Fraud prevention & regulatory accountability | Append-only DB records |
| **Consent Records** (`consent_records`) | Active consent + audit trail after withdrawal (**verify with Advocate**) | DPDP Act proof of valid consent | Timestamped DB records |
| **Customer Profile & Addresses** (after deletion request) | Anonymize/erase personal identifiers within `[DELETION_SLA_DAYS]` days unless legal hold applies | DPDP Data Principal erasure right | Deletion/anonymization workflow |

## 3. Account Deletion & Anonymization Workflow
1. Customer requests account deletion via app settings or `[PRIVACY_EMAIL]`.
2. Identity is verified to prevent unauthorized deletion requests.
3. Check for open blockers: active orders, pending refunds, active meal subscriptions, unresolved disputes.
4. Once cleared: personal identifiers (`name`, `email`, `phone`, `addresses`, `fcmToken`, `passwordHash`) are erased or irreversibly anonymized, while immutable order/invoice amounts required for statutory tax books remain linked only to an anonymized reference ID.

## 4. Backup & Disaster Recovery Security
- Automated encrypted database backups (see [DATABASE_BACKUP_GUIDE.md](../DATABASE_BACKUP_GUIDE.md) and [DISASTER_RECOVERY.md](../DISASTER_RECOVERY.md)) are stored privately with least-privilege access and expire per backup rotation policy (`[BACKUP_RETENTION_DAYS]` days).
- Erased user data residing in immutable backups is not re-activated in live systems; backups naturally overwrite upon expiry.
