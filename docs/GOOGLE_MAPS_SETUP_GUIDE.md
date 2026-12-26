# BiteRoute — Google Maps & Live GPS Setup Guide

> **Security Rule:** **NEVER** expose unrestricted Google Maps API keys! Always separate server-side keys from Android/iOS/Web client keys.

## 1. Google Cloud Project Setup
1. Open https://console.cloud.google.com and create a project (`biteroute-prod` / `biteroute-staging`).
2. Enable billing (Google provides monthly free-tier credit; set strict budget alerts!).
3. Enable only required APIs:
   - **Directions API** (server-side backend proxy in `TrackingService.getRouteEta`)
   - **Geocoding API** (optional address-to-coordinate lookup)
   - **Maps SDK for Android** & **Maps SDK for iOS** (when adding `google_maps_flutter`)

## 2. Key Restrictions
- **`GOOGLE_MAPS_SERVER_API_KEY` (Backend `.env` only):** Restrict by **IP address** + **Directions API**.
- **Android Key:** Restrict by **package name** + **SHA-1 fingerprint**.
- **iOS Key:** Restrict by **bundle identifier**.
- **Web Key (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`):** Restrict by **HTTP referrer** (`https://admin.yourdomain.com/*`).

## 3. Location Privacy & Retention Rules
- Riders must explicitly grant **`locationConsentGranted = true`** before going online or sending GPS coordinates.
- GPS logging stops once the delivery leaves active statuses (`ASSIGNED`, `ARRIVED_AT_RESTAURANT`, `PICKED_UP`, `ARRIVED_AT_CUSTOMER`) or the rider goes offline.
- Admin overview shows approximate coordinates (~110m precision) + stale-GPS (>10m) & delayed (>45m) flags.
- Schedule **`TrackingService.purgeExpiredLocationLogs(30)`** in production to enforce the 30-day retention policy.
