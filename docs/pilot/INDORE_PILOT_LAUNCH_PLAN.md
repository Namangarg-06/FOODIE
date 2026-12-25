# BiteRoute — Indore Pilot Launch Plan (Controlled Zone Rollout)

> **PLANNING DOCUMENT — NOT YET LAUNCHED.** No ads spent, no partners contacted automatically, no real customer orders accepted until Launch Readiness Gate is approved in Admin `/pilot`.  
> **Research Date:** 2026-12-26 | **Launch City:** Indore, Madhya Pradesh

---

## 1. Pilot Philosophy
Do **not** launch across all of Indore on Day 1. Spreading limited riders across wide distances destroys delivery ETAs and burns cash. BiteRoute launches in **1 primary compact zone + 1 secondary subscription-heavy zone**, validates unit economics and kitchen reliability, and expands **only after pilot KPIs pass review**.

## 2. Target Customer Segments Evaluation
| Segment | Order Frequency | Price Sensitivity | Subscription Fit | Pilot Priority |
| :--- | :--- | :--- | :--- | :--- |
| **Students / Coaching Aspirants** | Very High | High | **Very High (tiffin/mess)** | **Primary (Zone 2: Bhawarkua)** |
| **Hostel & PG Residents** | Very High | High | **Very High** | **Primary (Zone 2: Bhawarkua)** |
| **Working Professionals / IT Employees** | High (lunch + late-night) | Moderate | High (office lunch tiffin) | **Primary (Zone 1: Vijay Nagar)** |
| **Office Teams / Bulk Lunch** | Moderate | Low–Moderate | High | Secondary (B2B add-on) |
| **Families** | Moderate (weekends) | Low–Moderate | Low–Moderate | Phase 2 Expansion (Palasia) |

**Recommended Initial Focus:**
1. **Working Professionals & PG residents in Vijay Nagar** for higher AOV on-demand orders.
2. **Hostel / PG / Coaching Students in Bhawarkua** for recurring **Mess & Tiffin Meal Subscriptions** (BiteRoute's core differentiator vs Zomato/Swiggy!).

## 3. Food Provider Evaluation
- **On-Demand Core:** Independent Restaurants, Quick-Service Cafes, Cloud Kitchens (fast prep <20 min, reliable packaging).
- **Subscription Core:** Established Mess Services & Tiffin Providers (consistent daily lunch/dinner output, predictable capacity).
- **Home Kitchens:** Onboard selectively **only after** FSSAI Registration/License + hygiene/packaging verification.

## 4. Indore Launch Area Comparison Matrix (6 Zones Evaluated)
| Zone | Restaurants & Kitchens | Student / PG Density | Office / IT Density | Avg Delivery Radius | Competition | Operational Risk | Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Vijay Nagar (Scheme 54 / AB Rd)** | Very High | Moderate–High | **Very High** | Compact (2.5–3.5 km) | High (Zomato/Swiggy) | Moderate (peak traffic) | **RECOMMENDED — Pilot Zone 1 (On-Demand + Office Tiffin)** |
| **Bhawarkua (DAVV / Vishnupuri)** | High (mess/budget) | **Highest** | Low–Moderate | Compact (2.0–3.0 km) | High (on-demand), **Lower on managed subscriptions** | Low | **RECOMMENDED — Pilot Zone 2 (Mess & Tiffin Subscriptions)** |
| **Palasia (Old & New)** | Very High (premium/cafes) | Moderate | High | Compact (3.0 km) | Very High | Moderate–High (parking) | Phase 2 (after Zone 1+2 proof) |
| **Geeta Bhawan (AB Road)** | Moderate–High | Moderate | High | Medium (3.0–4.0 km) | High | Moderate (transit junction) | Phase 2 bridge corridor |
| **AB Road Corridor (general)** | Spread along artery | Mixed | Mixed | Long linear | High | Higher rider dead-km | Do not launch as a single zone |
| **Rau (IIM / Univ belt)** | Lower | High (campuses) | Low | **Wide / Spread out** | Moderate | **High (long ETA & empty returns)** | Defer until Phase 3 |

### Suggested Zone Config Values (Enter in Admin `/pilot` → Delivery Zones; Starts **Inactive**)
- **Zone 1 — `IDR_VIJAY_NAGAR`:** Center `22.7533, 75.8937` | Radius `3.5 km` | Base Fee `₹25` + `₹8/km` | Min Order `₹99` | Target ETA `35 min`
- **Zone 2 — `IDR_BHAWARKUA`:** Center `22.6926, 75.8678` | Radius `3.0 km` | Base Fee `₹20` + `₹6/km` | Min Order `₹79` | Target ETA `30 min`

## 5. Mess & Tiffin Subscription Pilot Strategy
- Target **hostel residents, PG students, and regular lunch office-goers** in Bhawarkua & Vijay Nagar.
- Start with **3–5 verified mess/tiffin providers** offering standardized **Weekly (6-day/7-day)** and **Monthly** vegetarian meal plans.
- Track daily: active subscribers, total lunch/dinner meal count vs provider capacity, skip requests before cutoff, delivery rider batch utilization, renewal rate, and quality complaints.
- Enforce **payment-verified activation** (`Razorpay` webhook) and unique daily meal fulfillment records.

## 6. Customer Acquisition & Consent-Safe Marketing Plan
> **Compliance Rule:** Send WhatsApp/SMS/email promotions **ONLY** to opted-in users (`promoAlerts = true`). Zero fake reviews, zero fake ratings, zero misleading discounts.

- **Channels:** Instagram Reels (behind-the-scenes local Indore kitchens), WhatsApp opt-in broadcasts, PG/hostel notice boards, college/coaching gate flyers (with permission), office lunch partnerships, **Table QR Stands** at onboarded restaurants, and the built-in Referral Code program.
- **First-Order Launch Offer (Configurable Example):** Flat `₹40` off on orders ≥ `₹199` (capped per-user = 1, funded from marketing budget, clear T&Cs).
- **2-Week Sample Social Media Content Calendar:**
  - *Week 1:* Mon (Brand intro: "Built in Indore"), Wed (Spotlighting verified hygienic local kitchen), Fri (Explain weekly tiffin pause/skip feature), Sun (Student meal combo reel).
  - *Week 2:* Tue (Meet our riders & road-safety pledge), Thu (Referral explainer), Sat (Weekend cafe highlight), Sun (Transparent feedback poll).
- **WhatsApp Opt-In Template (Draft):**  
  `Hi {{Name}}! You opted in for BiteRoute Indore updates. Fresh meals & flexible weekly tiffins are now open in {{ZoneName}}. Pause/skip anytime before cutoff. Use code {{Code}} (T&Cs apply). Reply STOP to opt out.`
- **Restaurant QR Stand Copy:**  
  `"Order Direct on BiteRoute — Fresh Local Food • Weekly & Monthly Tiffins • Transparent Pricing. Scan to browse {{RestaurantName}}'s menu."`

## 7. Illustrative Monthly Pilot Budget Assumptions (NOT Actual Expenses)
*Configure live assumptions in Admin `/pilot` or `PUT /v1/pilot/budget`. Adjust with real vendor quotes!*

| Category | Illustrative Monthly Assumption (INR) | Basis / Note |
| :--- | :--- | :--- |
| Cloud Hosting, DB & Storage | ₹8,000 | Staging + small prod API/DB/S3 (Indore-region) |
| Local Marketing & Print (QR/Flyers) | ₹15,000 | PG flyers, table stands, modest IG tests |
| Restaurant Acquisition (Field) | ₹10,000 | Local travel, onboarding print kit |
| Delivery Ops Buffer (Incentives/Minimums) | ₹20,000 | Early-stage idle-hour rider support |
| Customer Support Tooling / Part-time | ₹10,000 | Founder + part-time peak-hour support |
| Fixed Gateway / SMS / Maps Buffer | ₹5,000 | Maps/OTP API baseline |
| Refunds & First-Order Promo Pool | ₹15,000 | Controlled promo cap |
| Legal, CA & Compliance Monthly Reserve | ₹12,000 | Amortized retainer/filings reserve |
| Miscellaneous / Contingency | ₹5,000 | Buffer |
| **Total Assumed Monthly Operating Cost** | **₹1,00,000** | *Planning assumption only — NOT actual spend* |

## 8. Illustrative Order-Level Unit Economics (Use `/pilot` Calculator)
*Assumes ₹250 food subtotal, 15% commission, ₹25 customer delivery fee, ₹5 platform fee, ₹35 rider payout, 2% gateway fee on customer total, ₹20 platform promo share, ₹0 partner promo share, ₹12.50 GST (5% Sec 9(5) illustrative).*
- Customer Payment: `₹250 - ₹20 + ₹25 + ₹5 + ₹12.50 = ₹272.50`
- Platform Commission: `₹37.50` | Restaurant Payable: `₹212.50`
- Platform Gross Inflow (excl. tax): `₹37.50 + ₹25 + ₹5 = ₹67.50`
- Direct Costs: `₹35.00` (rider) + `₹5.45` (gateway) + `₹20.00` (platform promo) = `₹60.45`
- **Estimated Platform Contribution per Order:** **`+₹7.05`** *(Note: without the ₹20 first-order promo, steady-state contribution = **`+₹27.05/order`**!)*
- **Illustrative Break-Even Volume (at ₹27.05 steady contribution vs ₹1,00,000 fixed cost):** **~3,697 orders/month (~123 orders/day)**. *(Always verify with actual pilot data & CA tax review!)*

## 9. Remaining Pilot Risks
- Peak-hour rider shortages causing >45 min delivery delays.
- Unverified home kitchens or expired FSSAI certificates if onboarding is rushed.
- Promo burn exceeding unit contribution if coupons are too generous.
- High customer churn on subscriptions if tiffin taste/timing slips 2+ days in a row.
