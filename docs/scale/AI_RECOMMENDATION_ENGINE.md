# BiteRoute — AI Food Recommendation Engine (Phase 1: Explainable Rules)

> **Implementation:** `apps/api/src/modules/intelligence/` (`GET /v1/intelligence/recommendations`).  
> **Safety Rule:** **Zero paid black-box AI services** and **zero unsupported health or medical claims.**

## 1. Scoring Model (Deterministic First)
Before investing in ML infrastructure, BiteRoute ranks approved, open, available restaurants and dishes using real DB signals:
- Customer's past delivered orders (`Order Again` & `Favourite Restaurants`).
- Veg / non-veg filter & optional budget cap (`Budget-Friendly Meals`).
- Time-of-day meal slot hint (`Breakfast`, `Lunch`, `Snacks`, `Dinner`).
- Haversine distance (`calculateDistanceKm`) when location is provided.
- Restaurant rating (`avgRating`) & bestseller flags (`Trending Meals`).

Every ranked card includes human-readable **`reasons[]`** (e.g., *"Previously ordered by you"*, *"Approx. 1.8 km away"*, *"Highly rated locally"*).

## 2. Consent & Privacy Controls
- Checked against `consent_records` (`purpose = 'PERSONALIZATION'`).
- Users may opt out via `POST /v1/intelligence/personalization-consent`. When opted out, `isPersonalized = false` and `orderAgain` / `favouriteRestaurants` stay empty — falling back to non-personalized popularity & distance rankings.

## 3. When to Consider ML (Not Yet!)
Only evaluate embeddings/collaborative filtering once real Indore/multi-city data reaches **≥50,000+ delivered orders** and baseline A/B tests prove deterministic scoring has plateaued.
