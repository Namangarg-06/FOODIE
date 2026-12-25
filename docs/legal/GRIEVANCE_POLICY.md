# BiteRoute — Grievance Redressal Policy (Consumer Protection)

> **DRAFT TEMPLATE — NOT LEGALLY BINDING. MUST BE REVIEWED & FINALIZED BY A QUALIFIED INDIAN ADVOCATE.**  
> **Checked:** 2026-12-26 | **Official Sources:** Department of Consumer Affairs (https://consumeraffairs.nic.in) · Consumer Protection (E-Commerce) Rules, 2020 (Rule 4)

## 1. Confirmed Statutory Requirements (E-Commerce Rules, 2020 — Rule 4)
As an e-commerce entity operating a digital food marketplace in India, BiteRoute must prominently publish:
- **Legal Name & Geographic Address:** `[COMPANY_LEGAL_NAME]`, `[REGISTERED_ADDRESS_INDORE]`, Indore, Madhya Pradesh, India
- **Customer Support Contact:** `[SUPPORT_EMAIL]` | `[SUPPORT_PHONE]` | In-app **Help & Support**
- **Appointed Grievance Officer:**
  - **Name:** `[GRIEVANCE_OFFICER_NAME]`
  - **Designation:** Grievance Officer, BiteRoute
  - **Email:** `[GRIEVANCE_EMAIL]`
  - **Phone:** `[GRIEVANCE_PHONE]`
  - **Working Hours:** `[SUPPORT_HOURS]`
- **Statutory Deadlines (Verified 2026-12-26):**
  - **Acknowledgement:** Within **48 hours** of receiving a consumer complaint, with a **unique ticket number** (`ticketNumber`).
  - **Resolution:** Within **1 month (30 days)** from the date of receipt of the complaint.

## 2. Ticket Workflow Implemented in BiteRoute
BiteRoute's backend (`apps/api/src/modules/support`) and Admin Dashboard (`/support`, `/compliance`) enforce:
- Unique ticket ID generation (`ticket_number`) upon creation.
- Categories covering order, payment, refund, missing/wrong item, food quality, delivery delay, rider behavior, subscription, coupon/offer, account, and other issues.
- Tracked statuses: **`OPEN` → `ASSIGNED` → `IN_PROGRESS` → `WAITING_FOR_CUSTOMER` → `ESCALATED` → `RESOLVED` → `CLOSED`**.
- Complete audit trail via **`support_ticket_history`**.
- Threaded customer–agent chat (`support_messages`) with attachment support; **internal admin notes (`isInternalNote`) are strictly hidden from customers**.

## 3. Escalation Matrix
1. **Level 1 — Support Team:** Initial ticket triage, order/refund investigation, and standard resolution.
2. **Level 2 — Senior Support / Refund Ops:** Disputed claims, payment/Razorpay reconciliation, partner quality reviews.
3. **Level 3 — Grievance Officer (`[GRIEVANCE_EMAIL]`):** Escalated unresolved complaints, privacy/DPDP requests, regulatory or legal notices. Must resolve within the **1-month (30-day)** statutory window.

## 4. Seller & Pricing Transparency Obligations
- BiteRoute displays restaurant/provider legal/business name, FSSAI number (where applicable), transparent price breakdowns (item total, discounts, delivery fee, platform fee, taxes), cancellation rules, and estimated delivery windows **before** order confirmation.
- False reviews, fake urgency, drip pricing, and misleading advertisements are strictly prohibited.

## 5. Consumer Statutory Rights
- Consumers may approach the **National Consumer Helpline (NCH — https://consumerhelpline.gov.in / 1915)** or file a complaint before the competent **Consumer Disputes Redressal Commission** under the Consumer Protection Act, 2019 at any time. Nothing in BiteRoute's policies waives statutory consumer rights.
