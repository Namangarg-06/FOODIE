# BiteRoute — FSSAI Compliance Framework

> **DRAFT — REQUIRES LEGAL / FOOD-SAFETY CONSULTANT REVIEW. Checked: 2026-12-26.**  
> **Official Sources:** FSSAI (https://www.fssai.gov.in) · FoSCoS (https://foscos.fssai.gov.in)

## 1. Confirmed Requirement for BiteRoute (E-Commerce Marketplace FBO)
- Under FSSAI regulations, **E-Commerce FBOs (including marketplace/aggregator platforms facilitating orders between buyers and food sellers)** must **mandatorily obtain a Central License via FoSCoS irrespective of annual turnover** (Form B under Trade/Retail → E-Commerce; prescribed fee typically **₹7,500/year** — confirm latest fee on FoSCoS).
- Required platform duties:
  1. Verify every listed restaurant, cloud kitchen, mess, tiffin, home kitchen, or food seller holds a **valid FSSAI Registration or License**.
  2. **Display each seller's FSSAI license number** (and hygiene rating if applicable) on listings.
  3. Execute written **compliance agreements** with listed food sellers confirming primary food safety liability rests with the FBO.
  4. Support recall/shelf-life compliance for packaged items if sold.

## 2. Listed Provider Categories (Indore Launch)
| Provider Type | Required Before Approval on BiteRoute |
| :--- | :--- |
| Restaurants / Cafes / Hotels | Valid FSSAI Registration / State / Central License (per turnover) |
| Cloud Kitchens | Valid FSSAI License covering delivery/prepared foods |
| Mess & Tiffin Services | Valid FSSAI Registration or License (verify turnover & seat/meal count) |
| Home Kitchens | Valid FSSAI Registration (Form A) or State License based on turnover |
| Packaged Food Sellers | Valid FSSAI License + shelf-life/labeling compliance |

## 3. Platform Controls Implemented in BiteRoute
- `restaurant_partners.fssai_number`, `fssai_expiry_date`, and `fssai_verified` fields stored in PostgreSQL.
- Admin Compliance page (`apps/admin_web/src/app/compliance/page.tsx`) tracks pending partner verifications.
- **Unverified providers never appear in customer search** (`approvalStatus = APPROVED` required).
