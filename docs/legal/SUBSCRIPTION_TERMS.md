# BiteRoute — Meal Subscription Terms and Conditions

> **DRAFT TEMPLATE — NOT LEGALLY BINDING. MUST BE REVIEWED & FINALIZED BY A QUALIFIED INDIAN ADVOCATE.**  
> **Checked:** 2026-12-26 | Applies to daily, weekly, monthly, and custom meal subscriptions (Mess, Tiffin, Cloud Kitchen, Home Kitchen & Diet Providers).

## 1. Nature of Service & Provider Approval
- Meal subscriptions are offered through approved independent food providers listed on BiteRoute (`[COMPANY_LEGAL_NAME]`).
- Only providers holding valid, verified FSSAI registration/licensing (`approvalStatus = APPROVED`) and admin-approved meal plans may accept customer subscriptions.

## 2. Subscription Activation & Payment Gate
- Selecting a meal plan creates a subscription record in **`PENDING_PAYMENT`** status.
- **No paid subscription is activated until payment is verified server-side** via Razorpay signature verification / webhook confirmation.
- Prices, meal counts, delivery slots, included days, delivery charges, and applicable taxes are displayed transparently prior to checkout.

## 3. Daily Menus & Delivery Windows
- Providers publish daily menus and meal timings (breakfast, lunch, dinner) in advance.
- Minor menu substitutions may occur due to ingredient availability, provided nutritional/dietary type (veg/non-veg) is strictly respected and customers are notified where practical.
- Each scheduled meal generates **one unique fulfillment record** to prevent duplicate deliveries.

## 4. Skipping Meals (Cutoff Rule)
- Customers may skip an upcoming meal **only before the provider's configured server-time cutoff** (e.g., `[SKIP_CUTOFF_HOURS]` hours before the meal slot).
- Past meals cannot be skipped. Duplicate skip requests for the same meal date/slot are blocked by the backend.
- **Skip Extension / Credit Rule:** Extension of the subscription end date or issuance of a meal credit applies **only** if explicitly enabled in the purchased plan's **`extendOnSkip`** / credit terms. BiteRoute never silently alters expiry dates.

## 5. Pausing & Resuming Subscriptions
- Customers may pause an active subscription by selecting valid start and end dates, subject to the plan's **`maxPauseDays`** limit and notice rules.
- Resuming a paused subscription recalculates remaining scheduled meals strictly according to the plan's **`extendOnPause`** policy.
- Pause history is permanently logged and visible in **My Subscriptions**.

## 6. Provider Holidays & Weekly Offs
- Providers may declare scheduled weekly off days or extraordinary holidays and notify affected subscribers via BiteRoute.
- Meals falling on provider-declared holidays are rescheduled, extended, or credited according to the published plan terms.

## 7. Cancellation, Early Termination & Refunds
- Early cancellation refunds (if permitted by the specific plan) are calculated on unconsumed eligible meals less any disclosed administrative/discount adjustment (`[SUBSCRIPTION_CANCEL_FORMULA]`), processed via Razorpay per [REFUND_POLICY.md](REFUND_POLICY.md).
- Repeated quality failures or unexcused non-delivery by a provider entitle subscribers to support review and pro-rata refund or credit remedy.

## 8. Related Terms
- Promotional coupons, referral rewards, and non-cashable reward credits used on subscriptions are governed by [COUPON_AND_REFERRAL_TERMS.md](COUPON_AND_REFERRAL_TERMS.md).
- Disputes follow [GRIEVANCE_POLICY.md](GRIEVANCE_POLICY.md) and Indian law (courts at **Indore, Madhya Pradesh** — confirm arbitration wording with counsel).
