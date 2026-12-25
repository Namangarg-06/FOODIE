# BiteRoute — Route Optimization & ETA Architecture

## Current Implementation (Reuses Step 11 `TrackingModule`)
- Live routes, distances, and ETAs flow through the **backend Google Maps Directions API proxy** (`GOOGLE_MAPS_SERVER_API_KEY` stays strictly server-side; returns `503` instead of faking ETA when unconfigured).
- WebSocket tracking (`Socket.IO`) broadcasts authenticated, rider-only GPS updates to assigned customer rooms.
- Delay detection flags deliveries exceeding **45 min** (`PilotService.scanOperationalAlerts` & Admin `/tracking`).

## Planned Operational Enhancements (After Indore Pilot Data)
1. **Actual vs Estimated ETA Tracking:** Log predicted vs actual `deliveredAt - placedAt` to calibrate prep-time & traffic buffers per zone.
2. **Multi-Stop Batching (Tiffin Only First):** Mess/tiffin lunch deliveries share predictable drop clusters (hostels/PGs) — ideal for safe 2–4 stop routing **without** harming hot-food quality.
3. **Rider Safety Priority:** Routes respect legal roads and speed norms — never penalize riders into unsafe shortcuts.
