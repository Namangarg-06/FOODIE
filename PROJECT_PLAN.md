# BiteRoute — Project Plan

> **Original Identity Notice:** BiteRoute is a 100% original food delivery and meal subscription platform. All branding, UI design, colors, copy, icons, architecture, and source code will be created uniquely for BiteRoute — never copied from Zomato, Swiggy, or any other company.

---

## 1. Vision & Goal

**BiteRoute** connects four types of users through **one unified backend platform**:
1. **Customers** who want on-demand food delivery *or* predictable daily mess/tiffin meal subscriptions.
2. **Food Business Partners** — restaurants, cafes, hotels, cloud kitchens, mess halls, and tiffin services.
3. **Delivery Partners** who earn money by picking up and delivering orders and scheduled tiffin meals.
4. **Platform Admins** who manage approvals, quality, disputes, offers, finance, and live operations.

---

## 2. The Four Connected Applications + One Shared Backend

| # | Application | Platform & Stack | Primary Users |
| :--- | :--- | :--- | :--- |
| 1 | **Customer Mobile App** (`apps/customer_app`) | Flutter & Dart (Android / iOS) | Customers ordering food or subscribing to tiffin/mess plans |
| 2 | **Restaurant / Business Partner App** (`apps/restaurant_app`) | Flutter & Dart (Android / iOS) | Restaurants, cafes, hotels, cloud kitchens, mess & tiffin owners |
| 3 | **Delivery Partner Mobile App** (`apps/delivery_app`) | Flutter & Dart (Android / iOS) | Riders accepting and fulfilling deliveries |
| 4 | **Admin Web Dashboard** (`apps/admin_web`) | Next.js + TypeScript + Tailwind CSS | BiteRoute operations & support team |
| — | **Backend API & Realtime Server** (`apps/api`) | Node.js + NestJS + Prisma + PostgreSQL | Single source of truth used by all 4 apps |

---

## 3. Complete Feature Scope

### A. On-Demand Food Ordering (Restaurants, Cafes, Hotels, Cloud Kitchens)
- Discovery by location (nearby vendors sorted by distance, rating, ETA, price, veg/non-veg)
- Search across dishes, cuisines, and vendor names with filters & sorting
- Vendor storefront page with categories, menus, variants (e.g., Half/Full), add-ons (e.g., Extra Cheese), and preparation time
- Cart management, delivery address selection, bill breakdown (subtotal, taxes, delivery fee, platform fee, discount)
- Coupons, discounts, and promotional offers with eligibility rules
- Online payments via **Razorpay** (starting safely in **Test Mode**)
- Live order status updates + **Google Maps** live delivery partner tracking
- Ratings and reviews for both food/vendor and delivery experience
- Customer support tickets and order issue resolution

### B. Mess & Tiffin Meal Subscriptions (Key Differentiator!)
- Dedicated **Mess & Tiffin** listings filterable by meal type (Breakfast, Lunch, Dinner), veg/non-veg, price, and service area
- **Weekly** and **Monthly** meal subscription plans (plus optional short trial plans)
- **Daily subscription menus** published by mess/tiffin partners for each day & meal slot
- **Pause & Resume** a subscription for chosen dates (e.g., while travelling)
- **Skip individual meals** before the vendor's cutoff time (e.g., skip tomorrow's dinner)
- Automatic daily meal generation & dispatch tracking linked to the customer's subscription

### C. Partner Apps (Restaurant / Business & Delivery)
- **Restaurant / Business Partner App:**
  - Self-registration & KYC document upload (pending Admin approval)
  - Open/close store toggle & operating hours
  - Create/edit categories, menu items, variants, add-ons, prices & stock toggle
  - Publish **daily menus** for subscription plans
  - Instant order alerts (Socket.IO + FCM), accept/reject with prep time, mark preparing/ready
  - Subscription meal summary (how many Breakfast/Lunch/Dinner boxes to prepare today, excluding skipped/paused!)
  - Earnings overview & payout history
- **Delivery Partner App:**
  - Self-registration, vehicle details & KYC upload (pending Admin approval)
  - Go online / offline toggle
  - Incoming delivery offers with accept/reject countdown timer
  - **Google Maps** directions to pickup and customer drop-off
  - Live GPS location sharing while on active delivery
  - Pickup confirmation & customer drop-off OTP verification
  - Completed trips, earnings & payout history

### D. Admin Web Dashboard
- Overview KPIs (active orders, revenue, active subscriptions, online riders, pending approvals)
- Approve, reject, suspend, or inspect vendors (restaurants/cafes/hotels/cloud kitchens/mess/tiffin)
- Approve, reject, or suspend delivery partners
- Customer directory & order history lookup
- Live orders monitor on **Google Maps**
- Subscription oversight (active/paused/skipped meals)
- Create & manage coupons, offers, cuisines, and platform fees
- Payouts & financial ledger review (immutable records)
- Customer support ticket queue with replies and resolution tracking
- Audit log of every sensitive admin action

---

## 4. Approved Technology Stack

| Layer | Technology | Plain-English Purpose |
| :--- | :--- | :--- |
| **Mobile Apps (x3)** | **Flutter & Dart** | One clean codebase compiles all 3 apps for Android and iOS |
| **Admin Dashboard** | **Next.js (TypeScript)** | Fast, modern web control panel for BiteRoute admins |
| **Backend API** | **Node.js + NestJS (TypeScript)** | Organized, modular server that enforces all business rules & security |
| **Database** | **PostgreSQL 16 + PostGIS** | Reliable database for orders, users, menus & "nearby vendor" location queries |
| **Database ORM** | **Prisma ORM** | Makes reading/writing PostgreSQL safe, clean, and strongly typed |
| **Push Notifications** | **Firebase Cloud Messaging (FCM)** | Alerts users, partners & riders even when the app is closed |
| **Maps & Tracking** | **Google Maps Platform** | Shows vendor pins, addresses, routes, distances & moving rider markers |
| **Payments** | **Razorpay** | Handles UPI, cards, netbanking & wallets (Test Mode first, live later) |
| **Version Control** | **Git & GitHub** | Tracks every code change and backs up BiteRoute safely |
| **Supporting Infra** *(local dev via Docker)* | **Redis + Socket.IO + MinIO + Mailpit** | Fast cache, live tracking pub/sub, background jobs (daily meal scheduler), local photo storage & local test email inbox |

---

## 5. Non-Functional Requirements

- **Security:** Hashed passwords, short-lived JWT access tokens + rotating refresh tokens, strict Role-Based Access Control (RBAC), server-side price calculation (never trust prices sent from a phone!), Razorpay HMAC webhook verification, rate limiting, input validation.
- **Data Integrity:** All money stored as **integer paise** (never floating point), database transactions for checkout/dispatch/wallet updates, immutable `order_events` and `payout_ledger` audit trails.
- **Reliability:** Idempotency keys on checkout/payments so double-tapping never double-charges; strict order state machine; health check endpoints.
- **Scalability:** Modular monolith backend (`apps/api`) designed with clean domain boundaries so high-traffic modules (like Dispatch or Notifications) can later become separate microservices without rewriting business logic.
- **Originality & UX:** Dedicated BiteRoute design system inside `packages/flutter_core` and `apps/admin_web`.

---

## 6. Rules & Working Agreement

1. Work on **one milestone at a time** — never build the entire platform in one dump.
2. Never skip setup, security, or explanation steps.
3. Explain every command clearly **before** asking you to run it.
4. Never present fake/mock data as real production data (dev seed data will always be clearly labeled).
5. Never claim a feature works until it has been **actually tested** and results are shown.
6. Keep code clean, modular, secure, and well-commented for a beginner.
7. Never proceed to the next milestone without **your explicit approval**.

---

## 7. External Accounts Needed (Only When We Reach Those Milestones)

| Service | Needed At | Cost During Development |
| :--- | :--- | :--- |
| **GitHub** | Milestone 0 | Free |
| **Razorpay (Test Mode)** | Milestone 6 | Free (no real money moves) |
| **Google Maps Platform** | Milestone 8 | Free tier / credit (restrict keys tightly!) |
| **Firebase Console (FCM)** | Milestone 10 | Free |
