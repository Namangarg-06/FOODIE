# BiteRoute — Smart Search Architecture

> **Implementation:** `GET /v1/intelligence/search` & `GET /v1/intelligence/search/stats` (Admin).

## Capabilities Built
- Unified search across **Approved Restaurants**, **Available Menu Items**, **Cuisines**, **Mess & Tiffin Providers**, and **Approved Meal Plans**.
- Zero-dependency **typo tolerance** via Levenshtein edit distance (`<= 2` edits on tokens ≥3 chars — handles e.g., `biriyani` → `biryani`, `tifin` → `tiffin`).
- Filters: `city`, `vegOnly`, `maxPrice`; Sorting: `relevance`, `rating`, `price_asc`.
- Privacy-minimized **`search_events`** table tracks query volume and `convertedToOrder` to measure **search-to-order conversion**.

## Future Upgrade Trigger
Only introduce PostgreSQL `pg_trgm` / Meilisearch / Typesense if catalog exceeds **10,000+ menu items** or p95 query latency exceeds **250 ms**.
