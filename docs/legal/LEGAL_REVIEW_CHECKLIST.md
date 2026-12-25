# BiteRoute — Advocate & CA Legal Review Checklist (Pre-Launch)

> **ACTIONABLE SIGN-OFF CHECKLIST — NO LAUNCH UNTIL APPLICABLE ITEMS ARE VERIFIED BY QUALIFIED PROFESSIONALS.**  
> **Checked:** 2026-12-26 | **Target Launch Market:** Indore, Madhya Pradesh → Pan-India

## A. Confirmed Statutory Baselines vs Items Requiring Professional Sign-Off
| Area | Confirmed Baseline (Verified 2026-12-26) | Must Be Verified / Finalized by Advocate or CA |
| :--- | :--- | :--- |
| **1. Entity Structure** | Pvt Ltd recommended for multi-sided marketplace liability & future fundraising (vs LLP if strictly bootstrapped) | Incorporate via MCA SPICe+ (DIN, DSC, MOA/AOA, PAN, TAN, bank account); confirm founder equity/ESOP structure |
| **2. Local & Startup Registrations** | MP Shops & Establishments (Gumasta) portal: `labour.mponline.gov.in` | Confirm mandatory applicability for Indore office/dark-store; evaluate Udyam (MSME) & DPIIT Startup India eligibility |
| **3. FSSAI Compliance** | **E-Commerce FBO Central License mandatory irrespective of turnover** via FoSCoS (Form B; ~₹7,500/yr typical — confirm current fee) | Confirm exact license category/documents for BiteRoute + verify every Indore restaurant, cloud kitchen, mess, tiffin & home kitchen holds valid FSSAI before approval |
| **4. GST & Tax Classification** | **Sec 9(5) CGST Act** (Notif. 17/2021-CT(R)) covers restaurant services via ECO (typically 5%, no ITC); **NO Sec 52 TCS / GSTR-8** for Sec 9(5) (Circular 167/23/2021-GST); **0.5% TCS** for other non-notified supplies | Confirm exact GST/SAC codes for: (a) commission, (b) delivery fee, (c) platform fee, (d) mess/tiffin subscriptions, (e) ads/featured listings, (f) credit notes & hotel restaurant exceptions; confirm Income Tax TDS (e.g., Sec 194-O where applicable) |
| **5. Consumer Protection** | **E-Commerce Rules, 2020 (Rule 4):** Grievance Officer ack **48 hrs**, resolution **1 month (30 days)** | Appoint real Grievance Officer; finalize refund/cancellation fees, drip-pricing check, and terms disclosure placement in apps |
| **6. DPDP Act, 2023 & Rules, 2025** | Phase 1 (Nov 13, 2025) & Phase 2 (Nov 13, 2026) in effect; **Phase 3 core compliance deadline: May 13, 2027** (72h breach notice, consent, rights, children's data) | Finalize privacy notice (English + Hindi/regional check if needed), DPAs with Razorpay/Google/Firebase/Cloud, age-gating process, breach response drill & exact retention years |
| **7. Delivery Partner / Gig Worker Laws** | Independent contractor model commonly structured carefully | Review under **Code on Social Security, 2020** (aggregator/gig-worker obligations once notified/enforced in India & MP rules), accident/health cover, minimum payout & safety norms |
| **8. Payments & Reward Credits** | Standard Razorpay PG settles into BiteRoute's bank account — **not** automatic marketplace split | Apply for **Razorpay Route** or **RazorpayX Payouts** approval (KYC/nodal compliance); verify closed-loop promotional `reward_wallets` avoid RBI PPI licensing |
| **9. Legal Agreements** | Draft templates prepared in `docs/legal/` (9 agreements/policies + retention/checklists) | Fill all `[PLACEHOLDER]` fields; review indemnity, liability caps, arbitration seat (**Indore, MP**), force majeure & termination clauses |

## B. Insurance Matrix (Evaluate Quotes Before Public Launch)
- [ ] **Commercial General Liability (CGL) / Public & Product Liability:** Platform/third-party injury or food-safety claims exposure.
- [ ] **Cyber Liability Insurance:** Data breach response, legal defense, notification costs.
- [ ] **Delivery Partner Personal Accident / Medical Cover:** Road accident protection for active riders (standard industry expectation & potential statutory requirement).
- [ ] **Directors & Officers (D&O) Liability:** Evaluate once Pvt Ltd raises external capital.
- [ ] **Office / Equipment Fire & Theft Insurance:** For Indore office hardware/inventory (if any).

## C. Pre-Launch Technical Compliance Gate
- [ ] Run Prisma migration to create `fssai_expiry_date`, `fssai_verified`, and `consent_records`.
- [ ] Add automated cron job for **FSSAI expiry alerts** (30/15/7 days before expiry) and auto-suspend expired providers.
- [ ] Add automated cron job for **`TrackingService.purgeExpiredLocationLogs(30)`** and expired OTP/token cleanup.
- [ ] Configure real **SMTP + SMS OTP provider** and verify zero test credentials or mock KYC records exist in production DB.
- [ ] Confirm public display of **restaurant FSSAI number**, **transparent checkout tax/fee breakdown**, and **Grievance Officer contact** inside all customer-facing screens.
- [ ] Obtain **written sign-off** from both Advocate and CA prior to switching Razorpay to Live Mode or accepting public orders.

## D. Official Portals Index (Checked 2026-12-26)
- Ministry of Corporate Affairs (MCA): https://www.mca.gov.in
- Income Tax / PAN / TAN: https://www.incometax.gov.in
- Udyam Registration (MSME): https://udyamregistration.gov.in
- Startup India (DPIIT): https://www.startupindia.gov.in
- MP Labour / Gumasta Portal: https://labour.mponline.gov.in · http://www.labour.mp.gov.in
- FSSAI / FoSCoS: https://www.fssai.gov.in · https://foscos.fssai.gov.in
- CBIC / GST Portal: https://www.cbic.gov.in · https://cbic-gst.gov.in · https://www.gst.gov.in
- Consumer Affairs / NCH: https://consumeraffairs.nic.in · https://consumerhelpline.gov.in
- MeitY (DPDP): https://www.meity.gov.in
