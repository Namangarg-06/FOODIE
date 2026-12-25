# SOP — Restaurant / Mess / Tiffin Onboarding

> **Scope:** Indore Pilot Acquisition Pipeline (`Admin → Pilot Ops → Restaurant Leads`).  
> **Hard Rule:** **NEVER** activate a business until FSSAI, bank details, and signed agreement are verified.

## 9-Stage Onboarding Pipeline
1. **`LEAD_IDENTIFIED`** — Record business name, category (`RESTAURANT|CAFE|MESS|TIFFIN|CLOUD_KITCHEN|HOME_KITCHEN`), owner name, phone, zone, and source.
2. **`CONTACTED`** — Initial phone/in-person intro explaining BiteRoute's Indore pilot (no automated spam!).
3. **`MEETING_SCHEDULED`** — Confirm date/time (`followUpAt`) with decision maker.
4. **`PROPOSAL_SHARED`** — Share commission model, settlement cycle, subscription option (if mess/tiffin), and draft agreement.
5. **`COMMERCIAL_DISCUSSED`** — Record negotiated `proposedCommissionPercent`, packaging responsibility, and prep times.
6. **`DOCUMENTS_COLLECTED`** — Collect FSSAI Registration/License + expiry date, PAN/GST (if applicable), cancelled cheque/bank proof, and logo/menu photos.
7. **`VERIFICATION_COMPLETED`** — Admin verifies FSSAI validity on FoSCoS (`https://foscos.fssai.gov.in`), checks bank account match, uploads menu items with accurate veg/non-veg tags & prices.
8. **`AGREEMENT_SIGNED`** — Signed Partner Agreement archived privately (never public!).
9. **`ACTIVATED`** — System enforces `fssaiVerified = true`, `bankVerified = true`, `agreementSigned = true` before marking lead `ACTIVATED` and setting `approvalStatus = APPROVED`.

## Quality & Menu Check Before Going Live
- Verify operating hours, weekly off days, realistic prep time, and minimum order value.
- Confirm partner knows how to accept/reject orders in `apps/restaurant_app` and mark `READY_FOR_PICKUP`.
- Place **1 internal test order** (marked testing) before exposing restaurant in Limited Pilot.
