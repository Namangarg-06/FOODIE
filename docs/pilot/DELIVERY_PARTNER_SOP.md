# SOP — Delivery Partner Recruitment & Training

> **Scope:** Indore Pilot Fleet Onboarding (`Admin → Pilot Ops → Rider Training`).  
> **Data Minimization Rule:** Collect **only** necessary documents — driving licence (for motorized vehicles), government ID proof, vehicle RC, bank proof for payouts, and emergency contact.

## Onboarding Checklist
- [ ] Application submitted via `apps/delivery_app`.
- [ ] Identity & driving licence verified (for scooter/motorcycle/EV requiring licence).
- [ ] Vehicle registration & condition check (insulated delivery bag available).
- [ ] Bank account / UPI payout details verified (masked in standard APIs).
- [ ] Emergency contact name & phone recorded (`rider_onboarding_records`).
- [ ] Signed Delivery Partner Agreement archived.
- [ ] **7-Point Mandatory Training Completed:**
  1. **Customer Communication:** Polite greetings, no personal-number misuse, clear delay updates.
  2. **Food Handling:** Keep bags upright & sealed; separate hot/cold & veg/non-veg items.
  3. **Pickup Procedure:** Verify order number, item count, and sealed tamper-evident bag before leaving restaurant.
  4. **Delivery OTP:** **Never** mark an order `DELIVERED` without entering the customer's verified Delivery OTP.
  5. **Cash Handling (COD only if enabled):** Collect exact cash, mark payment receipt properly, deposit daily reconciliation.
  6. **Road Safety:** Mandatory helmet, no phone use while riding, obey traffic signals (never penalize riders into speeding).
  7. **Customer Privacy:** Delete screenshots, never store customer numbers/addresses, respect location consent toggle.
- [ ] Admin flips `approvalStatus = APPROVED` and marks `trainingCompleted = true`.
