# BiteRoute — Database Backup & Restore Guide

## 1. Automated Backup Strategy
- **Managed PostgreSQL PITR:** Enable Point-In-Time Recovery (7–30 day retention) in Supabase / AWS RDS.
- **Nightly Logical Dump:** Run encrypted `pg_dump` daily at **03:00 IST** (low Indore food-ordering traffic) and upload to a **strictly private** object storage bucket (`biteroute-db-backups-private`).

```bash
# Example nightly backup command
pg_dump --format=custom --no-owner --no-acl "$DATABASE_URL" \
  -f "biteroute_$(date -u +%Y%m%d_%H%M%S).dump"
```

## 2. Retention Policy
- Daily backups: retain **14 days**
- Weekly backups: retain **8 weeks**
- Monthly backups: retain **12 months**

## 3. Safe Restore Test (Run Monthly Against a SEPARATE Empty Test DB!)
```bash
# NEVER restore over production unless executing approved Disaster Recovery!
pg_restore --clean --if-exists --no-owner --no-acl \
  -d "$TEST_RESTORE_DATABASE_URL" biteroute_YYYYMMDD_HHMMSS.dump
```
Verify row counts on `users`, `orders`, `payments`, and `customer_subscriptions` after every test restore.
