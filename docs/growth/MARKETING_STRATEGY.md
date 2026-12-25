# BiteRoute — Marketing & Retention Strategy (Indore First)

> **Rule:** Sustainable growth over vanity downloads. **No ads spent and no campaigns published automatically.** All paid campaigns require explicit admin approval inside `/marketing`.

## 1. Strategic Pillars
1. **Hyper-Local Focus:** Concentrate spend & field effort strictly in **Vijay Nagar** and **Bhawarkua** until retention and contribution/order turn positive.
2. **Subscription Wedge:** Lead with **flexible weekly/monthly Mess & Tiffin plans** (pause/skip before cutoff) where incumbent food-delivery apps are weakest.
3. **Consent-First Communication:** Promotional push, WhatsApp, and email messages sent **only** to users with explicit opt-in (`promoAlerts = true` / `offerAlerts = true`).

## 2. Core Channels
| Channel | Role | Cost Profile | Tracking |
| :--- | :--- | :--- | :--- |
| **Restaurant QR Stands** | Convert dine-in/takeaway guests | Low (print) | `restaurant_qr_codes` (`scanCount` ≠ `orderCount`) |
| **Referral Program** | Peer-to-peer PG/office spread | Pay-per-qualified-order | `referrals` + `reward_transactions` |
| **Instagram / YT Shorts** | Local kitchen trust & tiffin demos | Organic first → small geo tests | Campaign UTM / discount code |
| **WhatsApp Business (Opt-In)** | Daily menu & renewal reminders | Low | Opt-in audience tags |
| **PG / Hostel / Office Ties** | Recurring bulk/lunch adoption | Low–Moderate | Dedicated campaign code |
| **Local SEO (`apps/web`)** | Intent searches ("tiffin in Bhawarkua") | Low (long-term) | Organic traffic & zone pages |

## 3. Customer Retention Playbook
- **Reorder Reminders:** Gentle prompt for frequent dishes (respecting notification prefs).
- **Subscription Renewal Nudges:** 3 days & 1 day before plan expiry (transactional/subscription alert).
- **Win-Back Campaigns:** Targeted non-cashable reward credit for users inactive >30 days (strict expiry & cap).
- **Personalized Zone Offers:** Weekend cafe deals in Vijay Nagar; exam-week study combos in Bhawarkua.
- **Feedback Loops:** Prompt optional `pilot_feedback` after delivered orders — fix real operational issues before spending more on ads!
