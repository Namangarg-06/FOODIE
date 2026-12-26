# BiteRoute — Step 24 Verified REST API Index (`/v1`)

> **Swagger UI (dev/staging):** `http://localhost:4000/docs`  
> **Global Security:** `JwtAuthGuard` + `RolesGuard` + `ThrottlerGuard` + `ValidationPipe({ whitelist, forbidNonWhitelisted })` + `AllExceptionsFilter` + `helmet()`.

## 1. Authentication (`/v1/auth`)
- `POST /register` · `POST /partner/register` · `POST /delivery/register`
- `POST /login` · `POST /admin/login` *(no public admin signup!)*
- `POST /otp/request` · `POST /otp/verify` · `POST /forgot-password` · `POST /reset-password`
- `POST /refresh` · `POST /logout` · `GET /sessions` · `DELETE /sessions/:sessionId`

## 2. Customer, Discovery & Catalog
- `GET/PATCH /users/me` · `POST /users/change-password`
- `GET/POST /addresses` · `PATCH/DELETE /addresses/:id`
- `GET /restaurants` *(filters: city, search, cuisine, type, pureVeg, minRating, maxPrepTime, isOpen, sort, page, limit)*
- `GET /restaurants/search-foods` *(filters: q, pureVeg, page, limit — now blocks `isRemovedByAdmin` items!)*
- `GET /restaurants/:id` · `GET /menus/...`
- `GET /categories` *(plus Admin CRUD: `POST /categories`, `PATCH /categories/:id`, `DELETE /categories/:id`)*

## 3. Restaurant Partner (`/v1/partner`)
- Partner profile & KYC documents, restaurant profile/hours/temp-close
- Categories & menu items CRUD + customizations + availability toggle
- Order queue: accept, reject with reason, start preparing, mark ready for pickup
- Mess & tiffin plans, daily menus, holidays & sales reports

## 4. Cart & Orders (`/v1/cart`, `/v1/coupons`, `/v1/orders`)
- Add/update/remove cart items (single-restaurant guard), apply coupon, server-side pricing
- `POST /orders` *(idempotent transaction, `PENDING_PAYMENT`, Haversine radius, CSPRNG `deliveryOtp`)*
- `GET /orders` · `GET /orders/:id` · `GET /orders/:id/track` · `POST /orders/:id/cancel` · `POST /orders/:id/reorder`

## 5. Delivery Partner & Tracking (`/v1/delivery`, `/v1/tracking`)
- Profile, KYC docs, online/offline toggle (`APPROVED` + `locationConsentGranted` gated)
- Delivery offers, atomic accept (`409` duplicate prevention), reject, pickup confirm, OTP-verified delivery, failed delivery report, earnings & history
- Authenticated Socket.IO gateway + backend Google Maps Directions proxy

## 6. Admin (`/v1/admin`, `/v1/pilot`, `/v1/intelligence`, `/v1/growth`)
- Dashboard stats (GOV strictly separated from Platform Revenue), customers, restaurants, pending approvals, KYC review, orders, payments, subscriptions, coupons, banners, tickets, settings & immutable `admin_audit_logs`
- Pilot ops (zones, leads, rider training, alerts, unit economics, launch gate)
- Growth (campaigns, QR codes, funnel analytics, scenarios)
- Intelligence (consent-first recommendations, typo-tolerant search, fresh-GPS rider scoring, BI + forecast, multi-city, scoped admin roles)

## 7. Payments (`/v1/payments`)
- `GET /my` · `POST /razorpay/order` *(server-side paise; public `keyId` only)* · `POST /razorpay/verify` *(HMAC-SHA256 timing-safe)* · `POST /cod` · `POST /webhooks/razorpay` *(raw body + idempotent)* · `POST /:paymentId/refund` *(Admin)*

## 8. Reviews & Notifications (`/v1/reviews`, `/v1/notifications`)
- `GET /reviews/restaurant/:restaurantId` · `POST /reviews` (`DELIVERED` only) · `PATCH /reviews/:reviewId` · `POST /reviews/:reviewId/reply` · `POST /reviews/:reviewId/report` · Admin moderation
- `GET /notifications` *(paginated)* · `PATCH /notifications/:id/read` · `PATCH /notifications/read-all` · `GET/PATCH /notifications/preferences` · `POST /notifications/device-token`
