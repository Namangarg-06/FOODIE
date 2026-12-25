# BiteRoute — Platform Commission and Settlement Policy

> **DRAFT TEMPLATE — NOT LEGALLY BINDING. MUST BE REVIEWED BY A QUALIFIED CHARTERED ACCOUNTANT & INDIAN ADVOCATE.**  
> **Checked:** 2026-12-26 | **Related:** [GST_TAX_COMPLIANCE.md](GST_TAX_COMPLIANCE.md)

## 1. Strict Accounting Separation
BiteRoute separates every financial component in its PostgreSQL ledger and Admin Dashboard:
- **Gross Order Value (GOV):** Total amount billed to the customer (food subtotal − discounts + delivery fee + platform fee + applicable taxes). **GOV is NOT BiteRoute's revenue.**
- **Restaurant / Provider Payable:** Order food value net of agreed commission, applicable GST/TDS deductions, partner-funded discounts, and verified refund/chargeback adjustments.
- **Delivery Partner Payout:** Per-delivery earnings, incentives, bonuses, and tips owed to approved riders.
- **Platform Revenue:** BiteRoute's commission, applicable platform fees, and advertising/featured-listing fees (net of BiteRoute-funded promo costs).

## 2. Configurable Commission & Fee Structure
- Default and restaurant-specific commission rates are configured in Admin **`/commissions`** (`[DEFAULT_COMMISSION_PERCENT]%` placeholder — confirm commercially before launch).
- All changes to commission rates, delivery charges, and platform fees are recorded in **`admin_audit_logs`** with administrator ID and timestamp.
- **Estimated vs Confirmed Earnings:** Partner and rider app dashboards clearly distinguish *estimated earnings* (pending order completion/reconciliation) from *confirmed settlements* (`payout_settlements` / `rider_payout_settlements`).

## 3. Payment Collection vs Marketplace Settlement (Razorpay)
- Standard **Razorpay Payment Gateway** settles customer funds into **BiteRoute's merchant bank account**. It does **not** automatically split payouts to restaurants or delivery partners.
- **Automated Marketplace Payout Options (Require Separate Approval & KYC):**
  - **Razorpay Route:** Split settlement to linked partner accounts (confirm Nodal/Escrow applicability & Razorpay compliance requirements).
  - **RazorpayX Payouts:** Batch/scheduled payouts to verified partner & rider bank accounts.
- Until automated split payouts are formally approved and activated, settlements must follow documented manual/scheduled bank reconciliation verified by the finance team/CA.

## 4. Settlement Cycle, Holds & Adjustments
- **Settlement Cycle:** `[SETTLEMENT_CYCLE]` (e.g., weekly T+`[N]` business days — confirm in partner agreement).
- **Permitted Deductions / Adjustments:** Refunds attributable to partner error, chargebacks, confirmed missing/spoiled item claims, unpaid platform fees, and statutory tax withholdings (GST / TCS if non-9(5) / Income Tax TDS — verify exact sections with CA).
- **Disputes:** Partners must raise settlement discrepancies within `[DISPUTE_WINDOW_DAYS]` days via partner support.

## 5. Tax Invoicing & Documentation
- Separate invoicing workflows must be verified by a CA for: (a) customer order invoices under GST **Section 9(5)** where applicable, (b) BiteRoute-to-partner B2B **commission/advertising tax invoices**, (c) **credit notes** for refunds, and (d) periodic **settlement statements**.
- Bank account numbers remain masked in standard API responses and protected by RBAC.

## 6. Regulatory & Governing Law
- Governed by applicable Indian laws (RBI payment aggregation guidelines, CGST/SGST Acts, Income Tax Act). Jurisdiction: **Indore, Madhya Pradesh** (`[INDORE_JURISDICTION_CLAUSE]`).
