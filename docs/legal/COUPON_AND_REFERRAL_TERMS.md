# BiteRoute — Coupon, Referral & Reward Credit Terms

> **DRAFT TEMPLATE — NOT LEGALLY BINDING. MUST BE REVIEWED & FINALIZED BY A QUALIFIED INDIAN ADVOCATE & CHARTERED ACCOUNTANT.**  
> **Checked:** 2026-12-26

## 1. Coupons & Promotional Offers
- Coupons (percentage, fixed discount, free delivery, first-order, restaurant-specific, subscription) are subject to server-side validation for **minimum order value, maximum discount cap, validity window, eligible restaurants/categories, total usage limit, and per-user usage limit**.
- Expired, inactive, or ineligible coupons cannot be applied. Unless expressly stated, coupons cannot be clubbed on a single order.
- Restaurant-funded campaigns require compliance with platform policies and admin approval where configured.
- Misleading discount disclosures are prohibited under the Consumer Protection (E-Commerce) Rules, 2020.

## 2. Referral Program
- Every eligible customer receives a unique referral code.
- **Qualifying Activity:** Referral rewards are issued **only after** the referred user completes a qualifying, verified, delivered order meeting the configured minimum value (`[MIN_REFERRAL_ORDER_VALUE]`).
- **Anti-Abuse Rules:**
  - **Self-referrals** (same user/device/payment pattern) are prohibited and blocked.
  - **Duplicate rewards** for the same referral are prevented via database uniqueness and idempotency keys.
  - BiteRoute reserves the right to withhold or reverse fraudulent rewards after audit review, without prejudice to consumer rights.
- Maximum referral rewards per user and reward expiry dates are configured in platform settings and disclosed before sharing.

## 3. Reward Wallet & Non-Cashable Credits
- BiteRoute maintains an **internal, immutable reward-credit ledger** (`reward_wallets` and `reward_transactions`).
- **Important Legal Distinction (Non-PPI / Non-Withdrawable):**
  - Reward credits, cashback credits, and referral bonuses are **promotional platform credits only**.
  - They are **NOT cash, NOT bank deposits, NOT a Prepaid Payment Instrument (PPI)**, cannot be withdrawn to a bank account or transferred to another user, and are kept strictly separate from real Razorpay payment collections.
  - Confirm with legal counsel / CA that the implemented closed-loop promotional credit model remains outside RBI PPI licensing triggers.
- Users cannot directly modify their wallet balance. Unused credits may expire after the disclosed expiry period (`[CREDIT_EXPIRY_DAYS]` days).

## 4. Cancellation & Refunds Involving Coupons/Credits
- If an order paid partly with coupons or reward credits is cancelled/refunded, **only the actual monetary amount paid via Razorpay/COD** is refunded as money. Eligible reward credits may be restored per policy; expired promotional coupons are generally not reinstated.

## 5. Governing Law & Grievances
- Governed by Indian law (Indore, MP jurisdiction placeholder). Questions or disputes may be raised via [GRIEVANCE_POLICY.md](GRIEVANCE_POLICY.md).
