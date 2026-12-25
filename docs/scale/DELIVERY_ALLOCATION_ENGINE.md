# BiteRoute — Intelligent Delivery Partner Allocation Engine

> **Implementation:** `POST /v1/intelligence/allocation/score-riders` (Admin scorer) + existing atomic assignment in `DeliveryService`.

## Scoring Rules (Lower Score = Better Match)
$$\text{score} = (2 \times \text{riderToRestaurantKm}) + (4 \times \text{activeAssignments}) - (0.5 \times \text{avgRating})$$

- Considers: rider live coordinates, distance to restaurant & customer (`calculateDistanceKm`), online & `APPROVED` status, active load vs `maxActiveOrdersPerRider`, and rider rating.
- **Stale / Missing GPS Safeguard:** Strictly filters out riders with `currentLat IS NULL`, `currentLng IS NULL`, or `lastLocationAt` older than `maxGpsAgeMinutes` (default **10 min**). Never assigns blindly on stale GPS!
- **Duplicate Prevention:** Actual assignment remains locked behind Prisma's atomic conditional `updateMany` inside `DeliveryService` (`409 Conflict` for competing riders).
- Authorized admins retain manual override/reassignment capability with audit logging.
