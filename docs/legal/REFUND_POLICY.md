# BiteRoute — Cancellation and Refund Policy

> **DRAFT TEMPLATE — NOT LEGALLY BINDING. MUST BE REVIEWED & FINALIZED BY A QUALIFIED INDIAN ADVOCATE & CHARTERED ACCOUNTANT.**  
> **Checked:** 2026-12-26 | **Reference:** Consumer Protection (E-Commerce) Rules, 2020 (https://consumeraffairs.nic.in)

## 1. Purpose & Scope
This policy governs cancellations, failed deliveries, and refunds for on-demand food orders placed on **BiteRoute** (`[COMPANY_LEGAL_NAME]`, Indore, Madhya Pradesh). Meal subscription pause/skip/credit terms are covered separately in [SUBSCRIPTION_TERMS.md](SUBSCRIPTION_TERMS.md).

## 2. Customer-Initiated Cancellation
| Order Stage | Cancellation Eligibility | Refund / Fee Policy (Configurable Placeholder) |
| :--- | :--- | :--- |
| **`PENDING_PAYMENT`** | Free to cancel / auto-expires after `[UNPAID_EXPIRY_MINUTES]` mins | No charge collected (if debited by bank/UPI, auto-reversed by bank/Razorpay) |
| **`PENDING_CONFIRMATION`** (before partner accepts) | Eligible for cancellation | `[FULL_REFUND_OR_FEE_RULE]` |
| **`CONFIRMED` / `PREPARING`** | Limited — food preparation may already have started | Up to `[CANCELLATION_FEE_PERCENT]%` cancellation deduction if partner confirms costs incurred; disclose clearly **before** user confirms cancellation |
| **`READY_FOR_PICKUP` / `PICKED_UP` / `OUT_FOR_DELIVERY`** | Not ordinarily cancellable for change of mind | No refund except for verified missing/wrong/spoiled items, partner fault, or non-delivery |

*Note:* Exact cancellation windows and fees must be displayed transparently on the checkout screen before order placement and finalized with legal counsel.

## 3. Partner Rejection, Stockout & Failed Delivery
- **Restaurant/Partner Rejects Order:** Eligible for a **full refund** of the verified online payment (or cancellation of pending payment authorization).
- **Failed Delivery (Customer Unreachable / Invalid Address):** Follow the verified contact attempt policy (`[CONTACT_ATTEMPTS]` calls within `[WAIT_MINUTES]` mins). Refund eligibility depends on documented fault; BiteRoute logs delivery failure reasons in the order history.
- **Wrong, Missing, or Food-Quality Issues:** Customers should raise a ticket via in-app **Help & Support** within `[CLAIM_WINDOW_HOURS]` hours with supporting photos where applicable. Verified claims may receive full/partial refund or eligible non-cashable reward credit (customer choice where required by law).

## 4. How Refunds Are Processed (Razorpay)
- Approved refunds for online payments are initiated strictly through **Razorpay's Refund API** by authorized BiteRoute administrators after reviewing payment verification status.
- **Not Instant:** Once initiated, refund settlement time depends on the customer's bank, card network, or UPI app (typically **5–7 business days** after bank processing — do **not** promise instant refunds).
- BiteRoute never marks a refund as `PROCESSED`/`COMPLETED` until confirmed by Razorpay webhook/API status.
- Duplicate refunds are prevented by backend idempotency and audit logs.

## 5. Cash on Delivery (COD) Orders
- COD is shown only when enabled by platform configuration (`cod_config`) and eligibility rules.
- Cancelled/rejected COD orders incur no online refund (unless an advance fee was collected). Refunds for verified quality disputes on paid COD orders are resolved via authorized bank/UPI transfer or consented reward credit with audit records.

## 6. GST Credit Notes & Accounting
- Full or partial refunds require corresponding **GST credit notes / accounting adjustments** between BiteRoute, the restaurant partner, and the customer where applicable (verify exact treatment with a Chartered Accountant — see [GST_TAX_COMPLIANCE.md](GST_TAX_COMPLIANCE.md)).

## 7. Escalation & Disputes
- Unresolved refund complaints may be escalated to BiteRoute's Grievance Officer per [GRIEVANCE_POLICY.md](GRIEVANCE_POLICY.md) (48-hour acknowledgement; 1-month resolution timeline under Consumer Protection (E-Commerce) Rules, 2020).
- Nothing in this policy limits a consumer's statutory rights before the appropriate Consumer Disputes Redressal Commission.
