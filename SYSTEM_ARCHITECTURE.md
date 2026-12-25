# BiteRoute — System Architecture

> This document explains how the **four BiteRoute applications** work together cleanly through **one shared NestJS backend**, why we use a **Modular Monolith** architecture, and how real-time tracking, payments, notifications, and meal subscriptions flow end to end.

---

## 1. High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Clients["Four Connected BiteRoute Applications"]
        C["Customer Mobile App (Flutter)"]
        R["Restaurant / Business Partner App (Flutter)"]
        D["Delivery Partner Mobile App (Flutter)"]
        A["Admin Web Dashboard (Next.js)"]
    end

    subgraph Backend["Single Shared Backend (apps/api — NestJS Modular Monolith)"]
        REST["REST API (/v1/*)"]
        WS["Socket.IO Realtime Gateway"]
        WH["Razorpay Webhook Endpoint"]
        CRON["Job Scheduler (BullMQ + Redis)"]

        subgraph Domains["Domain Modules"]
            AUTH["Auth & RBAC"]
            VEND["Vendors & Menus"]
            SUBS["Mess / Tiffin Subscriptions"]
            CART["Cart & Coupons"]
            ORD["Orders & State Machine"]
            DISP["Dispatch & Live Tracking"]
            PAY["Payments & Ledger"]
            SUP["Reviews & Support"]
            NOTIF["Notification Service"]
        end
    end

    subgraph Data["Data & Supporting Infrastructure"]
        PG[("PostgreSQL 16 + PostGIS (via Prisma)")]
        REDIS[("Redis 7 (Cache, Geo, Pub/Sub, Queues)")]
        S3[("MinIO (local) / S3 or R2 (prod)")]
    end

    subgraph External["External Services"]
        FCM["Firebase Cloud Messaging (FCM)"]
        GMAP["Google Maps Platform"]
        RZP["Razorpay Payment Gateway"]
    end

    C & R & D & A --> REST
    C & R & D & A <--> WS
    RZP --> WH

    REST & WS & WH & CRON --> Domains
    Domains --> PG
    Domains --> REDIS
    Domains --> S3
    NOTIF --> FCM
    DISP & VEND --> GMAP
    PAY --> RZP
```

---

## 2. How All Four Applications Communicate with the Same Backend

Think of the **NestJS backend (`apps/api`)** as BiteRoute's central brain (or air traffic control). **No app ever talks directly to the PostgreSQL database, Razorpay secrets, or another user's phone.** Every interaction passes through `apps/api` using **5 clear channels**:

### Channel 1: REST API over HTTPS (`https://api.../v1/...`)
- Used for normal actions: login, searching restaurants, reading menus, adding to cart, creating orders, skipping a tiffin meal, approving vendors.
- Every request & response uses clean **JSON** with a consistent format (`{ success: true, data: ... }` or `{ success: false, error: ... }`).
- All three Flutter apps use the **same shared Dart API client** inside `packages/flutter_core` so network code, error handling, and token refresh are written once and reused everywhere.

### Channel 2: Shared Authentication & Role-Based Access Control (RBAC)
- All four apps log in through the **same Auth module** and receive a short-lived **JWT Access Token** + rotating **Refresh Token**.
- Each token carries the user's `userId` and `role`:
  - `CUSTOMER` → can access Customer endpoints (`/orders`, `/cart`, `/subscriptions`).
  - `RESTAURANT_OWNER` → can access Partner endpoints (`/partner/*`) **only for vendors they own**.
  - `DELIVERY_PARTNER` → can access Delivery endpoints (`/delivery/*`) **only for jobs assigned to them**.
  - `ADMIN` → can access Admin endpoints (`/admin/*`).
- Even if someone inspects the mobile app, the backend **always checks the token and ownership** before returning or changing any data.

### Channel 3: Real-Time WebSockets (Socket.IO)
- Used when both apps are **open** and need instant updates without refreshing:
  - **New order alert** pops up immediately on the Restaurant Partner App.
  - **Order status bar** (`Accepted` → `Preparing` → `Out for Delivery`) updates live on the Customer App.
  - **Rider GPS pin** moves live every 3–5 seconds on the Customer App and Admin Live Map.
- Clients join private "rooms" (e.g., `order:{orderId}`, `vendor:{vendorId}`, `admin:live`) only after the backend verifies their JWT token and permission!

### Channel 4: Push Notifications (Firebase Cloud Messaging — FCM)
- Used when an app is **in the background or closed**.
- Each Flutter app registers its device's FCM token via `POST /v1/devices/fcm-token`.
- When an event happens (e.g., *"Order Accepted"*, *"New Delivery Offer"*, *"Tomorrow's Lunch Menu Published"*), the backend tells **Firebase**, which delivers the notification directly to that user's Android/iOS phone.

### Channel 5: Trusted Server-to-Server Webhooks & External APIs
- **Razorpay Webhooks:** After a customer pays in Razorpay checkout, **Razorpay directly notifies `POST /v1/webhooks/razorpay`** signed with a secret HMAC key. Our backend verifies the signature before marking the order as `PAID` / `PLACED`. (We never blindly trust a phone saying "payment succeeded!")
- **Google Maps Platform:** Apps show interactive maps & GPS; our backend uses Google Maps APIs for distance/ETA calculation and geocoding when needed (with API keys restricted in Google Cloud).

### Quick Communication Summary Table

| Event | Who Triggers It | Backend Action | Who Gets Notified & How |
| :--- | :--- | :--- | :--- |
| Customer places & pays order | Customer App + Razorpay | Verifies webhook, saves `PLACED` order, logs event | Restaurant App (**Socket.IO + FCM**), Admin Map (**Socket.IO**) |
| Restaurant accepts order | Restaurant App | Updates status to `ACCEPTED`, queues rider dispatch | Customer App (**Socket.IO + FCM**) |
| Rider moves on road | Delivery App (GPS) | Saves latest lat/lng in Redis Geo, broadcasts room event | Customer App & Admin Map (**Socket.IO**) |
| Customer skips tomorrow's tiffin | Customer App | Checks cutoff time, marks `subscription_meals` = `SKIPPED` | Restaurant App daily count updates (**REST + Socket.IO**) |
| Admin approves new restaurant | Admin Web | Changes status to `APPROVED`, logs audit entry | Restaurant App (**FCM push notification**) |

---

## 3. On-Demand Order Flow (Sequence Diagram)

```mermaid
sequenceDiagram
    actor C as Customer App
    participant API as NestJS API
    participant RZP as Razorpay
    actor R as Restaurant App
    participant Q as Dispatch Worker (BullMQ)
    actor D as Delivery App
    participant FCM as Firebase (FCM)

    C->>API: POST /v1/orders (with Idempotency-Key)
    API->>API: Validate cart, prices, coupon & stock from DB
    API->>RZP: Create Razorpay Order (amount in paise)
    RZP-->>API: razorpay_order_id
    API-->>C: Return orderId + razorpay_order_id
    C->>RZP: Complete test payment in Razorpay checkout
    RZP->>API: POST /v1/webhooks/razorpay (signed HMAC)
    API->>API: Verify signature & mark Order = PLACED
    API->>R: Emit Socket.IO "order.new" + send FCM
    R->>API: PATCH /v1/partner/orders/:id/accept
    API->>C: Emit "order.status_updated" + FCM
    API->>Q: Enqueue nearest-rider search
    Q->>D: Send delivery offer (Socket.IO + FCM)
    D->>API: POST /v1/delivery/offers/:id/accept (DB transaction lock)
    loop Every 3-5 seconds while delivering
        D->>API: POST/WS location update (lat, lng)
        API-->>C: Broadcast "rider.location_updated"
    end
    D->>API: Verify drop-off OTP & mark DELIVERED
    API->>C: Emit DELIVERED + FCM (prompt for review)
    API->>API: Record earnings in payout_ledger
```

---

## 4. Mess & Tiffin Meal Subscription Lifecycle

```mermaid
flowchart LR
    A["Vendor Creates Plan (Weekly / Monthly) + Daily Cutoff Time"] --> B["Vendor Publishes Daily Menus (Breakfast / Lunch / Dinner)"]
    B --> C["Customer Subscribes & Pays via Razorpay"]
    C --> D["System Generates Scheduled Meal Rows (subscription_meals)"]
    D --> E{"Before Cutoff Time?"}
    E -- "Customer Skips Meal" --> F["Meal Marked SKIPPED (excluded from kitchen count)"]
    E -- "Customer Pauses Subscription" --> G["Meals in Pause Range Marked PAUSED"]
    E -- "Active & Not Skipped" --> H["Daily Scheduler Moves Meal into Kitchen Queue"]
    H --> I["Vendor Sees Exact Meal Count & Prepares Tiffins"]
    I --> J["Assigned Rider Delivers (Live Map Tracking)"]
    J --> K["Delivered & Logged in History"]
```

**Beginner-Friendly Explanation of Pause/Skip Rules:**
- Every meal slot (e.g., Lunch at 12:30 PM) has a vendor **cutoff time** (e.g., 9:00 AM the same morning, or 8:00 PM the night before).
- Before cutoff, the customer can **skip** that meal or **pause** a date range.
- Depending on platform policy (`platform_settings`), skipped/paused days either **extend the subscription end date** automatically or credit the customer's **meal balance**!
- After cutoff, food preparation has started, so the backend politely rejects skip requests with a clear error message.

---

## 5. Monorepo Folder Structure

```text
biteroute/
├── apps/
│   ├── customer_app/          # Flutter & Dart — Customer Mobile App
│   ├── restaurant_app/        # Flutter & Dart — Restaurant / Mess / Tiffin Partner App
│   ├── delivery_app/          # Flutter & Dart — Delivery Partner App
│   ├── admin_web/             # Next.js + TypeScript — Admin Web Dashboard
│   └── api/                   # NestJS + TypeScript — Shared Backend API & Realtime Server
├── packages/
│   ├── flutter_core/          # Shared Dart package (theme, API client, Socket helper, models)
│   ├── shared-types/          # Shared TypeScript enums & API response envelopes
│   └── db/                    # Prisma schema, migrations, PostGIS helpers, seed scripts
├── infra/
│   └── docker-compose.yml     # Local PostgreSQL+PostGIS, Redis, MinIO & Mailpit
├── docs/
│   └── SETUP_GUIDE.md         # Windows software installation guide
├── PROJECT_PLAN.md
├── SYSTEM_ARCHITECTURE.md
├── DATABASE_DESIGN.md
├── API_DOCUMENTATION.md
├── DEVELOPMENT_ROADMAP.md
├── DEVELOPMENT_PROGRESS.md
├── .env.example
├── .gitignore
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── README.md
```

**Why share `packages/flutter_core`?**
All 3 Flutter apps need the same BiteRoute brand theme, login token storage, HTTP interceptor, and error banners. Sharing them avoids copy-pasting code 3 times and guarantees consistent UX.

---

## 6. Security & Reliability Checklist (Built Into `apps/api`)

1. **Zero Client Trust:** Prices, taxes, delivery fees, coupon discounts, and subscription totals are **always calculated on the backend** from PostgreSQL records.
2. **Webhook Verification:** Razorpay payment confirmation checks the cryptographic HMAC-SHA256 signature on the raw request body.
3. **Token Security:** Access tokens expire quickly (15 min); refresh tokens are hashed in PostgreSQL and rotated on use so stolen tokens can be revoked immediately.
4. **Concurrency Safety:** Rider acceptance and coupon redemptions use **atomic PostgreSQL transactions** so two riders can never accept the same order.
5. **Input Validation:** NestJS `ValidationPipe` strips unexpected fields and rejects malformed payloads before reaching business logic.
6. **Rate Limiting & Headers:** Redis-backed throttling on auth/OTP/checkout endpoints + Helmet security headers + strict CORS allowlist.
7. **Secrets Hygiene:** `.env`, `google-services.json`, `GoogleService-Info.plist`, and Firebase service account JSON files are all in `.gitignore`.
8. **Environments:** Separate configurations for `development`, `staging`, and `production`.
9. **Logging & Correlation IDs:** Every API request gets a unique `requestId` for easy debugging in structured Pino logs.

---

## 7. Path from Modular Monolith to Future Scale

When BiteRoute grows to high traffic:
- **Stage 1 (Now):** One well-organized NestJS modular monolith + PostgreSQL + Redis. Fast to build, easy to debug, low hosting cost.
- **Stage 2 (Growth):** Run multiple NestJS API containers behind a load balancer (already supported by Redis Socket.IO adapter!). Add PostgreSQL read replicas for search/discovery.
- **Stage 3 (Hyper-scale):** Extract high-volume modules (`dispatch-tracking`, `notifications`, `search`) into independent microservices using the exact same module boundaries we build today.

---

## 8. Step 11 — Real-Time Tracking, Socket.IO & Google Maps Setup

- **Authenticated Socket.IO Gateway** (`apps/api/src/modules/tracking/tracking.gateway.ts`):
  - Validates JWT on `handleConnection` (disconnects unauthenticated clients).
  - Rooms: `order:{orderId}` (customer, owning partner, assigned rider, or admin only) and `admin:live` (admin only).
  - Event `rider:location`: strictly restricted to `DELIVERY_PARTNER` with `locationConsentGranted = true`, `isOnline = true`, and active assignment ownership — prevents spoofing!
- **Google Maps Directions Proxy** (`GET /v1/tracking/route-eta`): uses `GOOGLE_MAPS_SERVER_API_KEY` on backend only; always marks ETA as `isEstimate: true` (never guaranteed).
- **Retention Policy:** `TrackingService.purgeExpiredLocationLogs(30)` removes GPS breadcrumbs older than 30 days.

---

## 9. Step 12 — Meal Subscription State & Policy Rules

- Only **`APPROVED`** providers and **`APPROVED`** subscription plans appear to customers or accept signups.
- Paid subscriptions always start **`PENDING_PAYMENT`** and require a verified **`CAPTURED`** Razorpay payment before moving to **`ACTIVE`**.
- Expiry dates are **never silently extended** — `extendOnSkip` and `extendOnPause` flags on each `SubscriptionPlan` govern date extensions explicitly.
- Unique constraint `[subscription_id, service_date, meal_slot]` prevents duplicate scheduled meal generation.

---

## 10. Step 13 — Notifications Opt-In & Non-Cashable Reward Credits

- Promotional/offer alerts default to **opted out** (`promoAlerts: false`, `offerAlerts: false`) and are enforced server-side inside `NotificationsService.createEvent`.
- Reward credits live in a separate immutable ledger (`reward_wallets` + `reward_transactions`), never mixed with Razorpay cash settlements and never directly editable by customers.

---

## 11. Step 14 — Support Privacy & Review Integrity

- Customer & partner queries strictly exclude `support_messages.is_internal_note = true` at the Prisma query layer.
- Restaurant and delivery partner rating averages are recalculated from real visible DB reviews only.
