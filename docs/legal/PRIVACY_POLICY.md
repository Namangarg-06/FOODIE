# BiteRoute — Privacy Policy (India / DPDP Act, 2023)

> **DRAFT TEMPLATE — NOT LEGALLY BINDING. MUST BE REVIEWED & FINALIZED BY A QUALIFIED INDIAN ADVOCATE.**  
> **Checked:** 2026-12-26 | **Official References:** MeitY (https://www.meity.gov.in) · Digital Personal Data Protection Act, 2023 & DPDP Rules, 2025 (G.S.R. 846(E))

## 1. Data Fiduciary Identity
- **Entity:** `[COMPANY_LEGAL_NAME]` ("BiteRoute"), CIN `[CIN]`
- **Registered Address:** `[REGISTERED_ADDRESS_INDORE]`, Indore, Madhya Pradesh, India
- **Privacy / Grievance Officer:** `[GRIEVANCE_OFFICER_NAME]` | Email: `[PRIVACY_EMAIL]` | Phone: `[GRIEVANCE_PHONE]`

## 2. DPDP Rules, 2025 Commencement Timeline (Verified 2026-12-26)
- **Phase 1 — Nov 13, 2025:** Rules 1, 2, 17–21 (definitions & Data Protection Board setup) — **in effect**.
- **Phase 2 — Nov 13, 2026:** Rule 4 (Consent Manager registration framework) — **in effect**.
- **Phase 3 — May 13, 2027:** Rules 3, 5–16, 22, 23 (full notice, consent, 72-hour breach intimation, Data Principal rights, children's data safeguards, Significant Data Fiduciary duties, penalties) — **upcoming mandatory deadline**.
- *Note:* Publishing this privacy policy alone does **not** constitute legal compliance. Operational controls, notices, and vendor contracts must be verified by counsel prior to production launch.

## 3. Personal Data We Collect & Purpose Limitation (Data Minimization)
| Category | Data Points | Primary Purpose |
| :--- | :--- | :--- |
| **Account & Identity** | Name, email, mobile number, hashed password, role | Account creation, authentication, OTP verification, fraud prevention |
| **Delivery & Location** | Saved addresses, GPS coordinates (explicit consent required) | Order delivery, delivery-radius validation, active-delivery tracking |
| **Orders & Subscriptions** | Cart items, order history, meal preferences, pause/skip logs | Fulfilling food orders & weekly/monthly meal subscriptions |
| **Payments** | Razorpay order/payment IDs, method type, refund references (no raw card/CVV stored) | Payment verification, refunds, GST/statutory reconciliation |
| **Partner / Rider KYC** | FSSAI number, PAN/business proofs, vehicle/driving licence, masked bank details | Statutory verification & admin approval before onboarding |
| **Device & Notifications** | FCM device tokens, notification preferences, support attachments | Order updates, opted-in offers, customer support |

## 4. Consent Management & Technical Controls
- BiteRoute records explicit, timestamped user consent in PostgreSQL (`consent_records` table) and separates **essential transactional alerts** from **optional promotional/offer/referral alerts** (`notification_preferences` defaults to `promoAlerts: false`, `offerAlerts: false`).
- Rider background/live location tracking is gated behind explicit **`locationConsentGranted`** and active-delivery status only.
- Users may withdraw optional consent at any time via app settings or by emailing `[PRIVACY_EMAIL]`.

## 5. Data Sharing & Processor Obligations
- Personal data is shared strictly on a need-to-know basis with:
  - **Approved Restaurant / Mess / Tiffin Partners** (order items, customer first name/instructions needed to prepare food).
  - **Assigned Delivery Partners** (pickup/drop address and delivery verification flow during active assignment only).
  - **Service Providers (Data Processors):** Razorpay (payments), Google Maps Platform (routing/geocoding), Firebase Cloud Messaging (notifications), cloud hosting & object storage providers (`[CLOUD_PROVIDER_NAME]`).
- Written **Data Processing Agreements (DPAs)** confirming security safeguards and purpose limits must be executed with every vendor before production launch.
- BiteRoute does **not** sell personal data to third parties.

## 6. Data Principal Rights (Access, Correction, Erasure & Grievance)
Under the DPDP Act, 2023 (and as operationalized under DPDP Rules, 2025), eligible users may request:
- **Access** to a summary of personal data processed and sharing categories.
- **Correction, completion, or updating** of inaccurate personal data.
- **Erasure / Account Deletion**, subject to statutory retention obligations (e.g., GST invoices, payment/refund ledgers, audit logs — see [DATA_RETENTION_POLICY.md](DATA_RETENTION_POLICY.md)).
- **Nomination** of another individual to exercise rights in the event of death or incapacity (where applicable).
- **Grievance Redressal** via `[PRIVACY_EMAIL]` or in-app Help & Support (see [GRIEVANCE_POLICY.md](GRIEVANCE_POLICY.md)).

## 7. Children's Data Safeguards
- BiteRoute accounts are intended for users **18 years of age or older** (subject to verification process reviewed by counsel). BiteRoute does not knowingly perform behavioral tracking or targeted advertising directed at children under 18.

## 8. Data Security & Breach Response
- Passwords hashed with `bcryptjs`; short-lived JWT access tokens + rotated refresh tokens; HTTPS in production; HMAC-SHA256 webhook verification; strict role-based access control.
- In the event of a confirmed personal data breach affecting users, BiteRoute's incident response procedure requires containment, forensic logging, assessment, and **intimation to the Data Protection Board of India and affected Data Principals** within statutory timelines (including the **72-hour notification requirement** under DPDP Rules, 2025 Phase 3 — verify final procedure with legal counsel).

## 9. Updates & Governing Law
- Material changes will be notified via the app or `[PRIVACY_EMAIL]`. Governed by the laws of India; jurisdiction `[INDORE_JURISDICTION_CLAUSE]`.
