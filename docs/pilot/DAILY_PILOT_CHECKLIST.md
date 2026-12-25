# Daily Pilot Operations Checklist (Indore)

> **Date:** `____-__-__` | **Operator:** `____________` | **Active Zone(s):** `____________`

## 1. Morning / Pre-Lunch Check (10:30 AM)
- [ ] Backend `/v1/health` and `/v1/health/ready` green.
- [ ] Operating mode confirmed (`INTERNAL_TESTING` / `LIMITED_PILOT` / `PUBLIC_LAUNCH`).
- [ ] Active lunch restaurants open and menus updated (no sold-out items live).
- [ ] Mess & Tiffin **daily lunch meal count** matched against provider capacity & skips locked.
- [ ] Minimum approved & trained riders online in each active zone.

## 2. Peak Lunch Window (12:00 PM – 2:30 PM)
- [ ] Run **Scan Live Orders Now** (`Admin → Pilot Ops → Ops Alerts`) every 15–20 mins.
- [ ] Resolve any `RESTAURANT_NO_ACCEPT` (>5 min) or `RIDER_UNASSIGNED` (>5 min) immediately.
- [ ] Monitor live tracking map (`/tracking`) for delayed deliveries (>45 min).
- [ ] Respond to open support tickets promptly.

## 3. Afternoon / Pre-Dinner Check (5:30 PM)
- [ ] Review afternoon refund requests & failed deliveries.
- [ ] Confirm dinner menu availability & Mess/Tiffin dinner count.
- [ ] Confirm evening shift riders online.

## 4. Peak Dinner Window (7:00 PM – 10:30 PM)
- [ ] Repeat alert scans and live tracking checks.
- [ ] Monitor late-night closures cleanly so no order hits a closed kitchen.

## 5. End-of-Day Reconciliation (11:00 PM)
- [ ] All active orders settled (`DELIVERED`, `CANCELLED`, `FAILED_DELIVERY` logged).
- [ ] Pending Razorpay webhook failures = `0` (escalate any mismatch).
- [ ] Log top 3 operational issues & customer feedback items for tomorrow's standup.
- [ ] Record COD cash reconciliation (if COD enabled).
