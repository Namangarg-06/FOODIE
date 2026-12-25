# BiteRoute — Business Intelligence & Financial Analytics

> **Implementation:** `GET /v1/intelligence/bi` & `GET /v1/intelligence/restaurants/:id/insights` + Admin **`/intelligence`**.

## Core Accounting Distinction
- **Gross Order Value (GOV)** (`total_amount`) is **NOT BiteRoute's revenue**.
- Tracked separately: `foodSubtotal`, `deliveryRevenueCollected`, `platformFeeRevenueCollected`, `discountsApplied`, `processedRefunds`, `confirmedRiderPayouts`, and `activeSubscriptionGrossValue`.
- **Restaurant Insights:** Best sellers, low performers, peak hours, repeat customers, and deterministic operational suggestions (zero fake metrics!).

## Forecasting Policy
- Trailing **30-day moving average** projects next 7-day/30-day orders and estimated peak riders.
- Every forecast payload carries the explicit label **`ESTIMATE_ONLY_NOT_ACTUAL_RESULTS`** — never displayed as realized performance.
