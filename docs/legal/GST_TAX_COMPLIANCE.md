# BiteRoute — GST & Tax Compliance Guide (India)

> **DRAFT — VERIFY ALL RATES, SAC CODES & INVOICING WITH A QUALIFIED CHARTERED ACCOUNTANT BEFORE LAUNCH. Checked: 2026-12-26.**  
> **Official Sources:** CBIC (https://www.cbic.gov.in / https://cbic-gst.gov.in) · GST Portal (https://www.gst.gov.in)

## 1. Confirmed Legal Provisions (CBIC)
- **Section 9(5), CGST Act — Restaurant Services via ECO** (*Notification No. 17/2021-CT(Rate), effective Jan 1, 2022*):
  - Electronic Commerce Operator (BiteRoute) is treated as the **deemed supplier** liable to pay GST on **restaurant services** supplied through the platform (generally **5% without Input Tax Credit** for standard restaurant supplies — confirm specific hotel/non-restaurant exceptions with CA!).
- **Section 52 TCS Interaction** (*CBIC Circular No. 167/23/2021-GST*):
  - **NO Section 52 TCS and NO GSTR-8** for restaurant services already notified under **Section 9(5)**.
  - For **other non-notified goods/services**, Section 52 TCS applies at **0.5%** (0.25% CGST + 0.25% SGST, or 0.5% IGST — reduced effective July 10, 2024).

## 2. Transactions Requiring Separate CA Classification
| Revenue / Transaction Type | Potential Treatment (Verify With CA) |
| :--- | :--- |
| Restaurant food orders (via BiteRoute) | Section 9(5) deemed supply (typically 5% no ITC) |
| Platform commission charged to partners | Separate B2B service supply (tax invoice from BiteRoute to partner) |
| Delivery charges & platform fee | Verify composite vs independent supply treatment under Section 9(5) |
| Mess / tiffin / meal subscriptions | Verify exemption vs restaurant-service classification carefully with CA |
| Advertising / featured listing revenue | Separate B2B advertising service supply |
| Refunds / cancellations | Credit notes & GST adjustment tracking required |

## 3. Platform Tax Architecture
- All tax percentages live in configurable **`platform_settings` (`pricing_config`)** — never permanently hardcoded!
- **Gross Order Value (GOV)** is strictly separated from **Platform Revenue** across backend & Admin Dashboard.
