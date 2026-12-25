# SOP — Refund Handling & Reconciliation

> **Hard Rule:** **NEVER** mark a refund as completed until confirmed by **Razorpay's Refund API / webhook**. Never promise instant bank refunds.

## Eligibility & Approval Flow
1. **Verify Payment Record:** Confirm `payments.status = CAPTURED` and exact amount paid (monetary portion only — never refund promotional coupon discounts or non-cashable reward credits as bank cash!).
2. **Determine Cause & Liability:**
   - Partner rejection / stockout / verified spoiled or wrong item → **Full/partial refund** (debit partner settlement if partner fault).
   - Customer unreachable / invalid address (after documented attempts) → Follow published [REFUND_POLICY.md](../legal/REFUND_POLICY.md).
   - Duplicate payment debit → Verify Razorpay IDs and refund duplicate capture immediately.
3. **Execute Refund:** Authorized admin initiates refund via `POST /v1/payments/:paymentId/refund` (`Admin → Payments`). Backend checks idempotency to prevent double refunds.
4. **Customer Communication:** Share refund reference ID and clearly state that bank/UPI settlement typically takes **5–7 business days** after bank processing.
5. **Audit & GST Credit Note:** Log reason in `admin_audit_logs` and flag credit note adjustment for CA monthly GST reconciliation.

## Cash on Delivery (COD)
- Only handle COD refunds for verified quality/wrong-item disputes on **actually collected** COD payments via audited bank/UPI transfer or consented reward credit.
