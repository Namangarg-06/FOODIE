# SOP — Food Quality & Safety Escalation

> **Zero Tolerance:** Customer health always overrides order revenue or restaurant relationships.

## Incident Severity Levels
- **Level 1 (Minor — Taste/Temperature/Spill):** Verify photos, apologize, coordinate packaging feedback with restaurant, issue partial refund/credit per policy.
- **Level 2 (Moderate — Wrong Veg/Non-Veg or Undercooked/Stale):** Full refund of affected order immediately; place warning note in partner file; pause item until partner confirms root cause.
- **Level 3 (Critical — Foreign Object, Suspected Food Poisoning, Expired Packaged Food):**
  1. Immediately **suspend the restaurant/item** from customer listings (`isTemporarilyClosed = true` or `approvalStatus = SUSPENDED`).
  2. Refund the customer fully and advise seeking medical care immediately if unwell.
  3. Preserve order details, batch/item photos, kitchen timestamps, and delivery records.
  4. Notify founder/legal counsel within **1 hour** and check FSSAI recall/reporting obligations.
  5. Do **not** reactivate the provider until corrective action is verified and documented.

## Documentation Rules
- Never delete legitimate negative customer reviews.
- Record all suspension/reactivation decisions inside `admin_audit_logs` and `verification_history`.
