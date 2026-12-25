# BiteRoute — API Documentation (Design Specification)

> This is the **contract** shared by all four apps (`customer_app`, `restaurant_app`, `delivery_app`, `admin_web`) and the NestJS backend (`apps/api`). Once we build `apps/api` starting in **Milestone 2**, NestJS will also auto-generate interactive **Swagger/OpenAPI docs** at `http://localhost:4000/docs`.

---

## 1. General Conventions

- **Base URL (local dev):** `http://localhost:4000/v1`
- **Format:** `application/json` (except file uploads which use `multipart/form-data` or S3 presigned URLs)
- **Auth Header:** `Authorization: Bearer <accessToken>`
- **Idempotency Header (required for checkout/payments):** `Idempotency-Key: <unique-uuid>`
- **Role Tags:** `[PUBLIC]` · `[AUTH]` (any logged-in user) · `[CUSTOMER]` · `[RESTAURANT]` · `[DELIVERY]` · `[ADMIN]`
- **Money Format:** All prices & amounts in JSON are integer **paise** (`24950` = ₹249.50) accompanied by `currency: "INR"`.

### Standard Success Response
```json
{
  "success": true,
  "data": { "id": "uuid", "name": "Example" },
  "meta": { "page": 1, "limit": 20, "total": 142 }
}
```

### Standard Error Response
```json
{
  "success": false,
  "error": {
    "code": "MEAL_SKIP_CUTOFF_PASSED",
    "message": "Sorry, this lunch meal can no longer be skipped after 9:00 AM.",
    "requestId": "req_01HXYZ..."
  }
}
```

### Common HTTP Status Codes
| Code | Meaning |
| :--- | :--- |
| `200` / `201` | OK / Created |
| `400` | Validation error or invalid request |
| `401` | Missing, invalid, or expired JWT token |
| `403` | Logged in, but wrong role or not the owner of this resource |
| `404` | Resource not found |
| `409` | Conflict (e.g., duplicate account, rider already took this offer) |
| `422` | Business rule rejected (e.g., coupon expired, skip cutoff passed) |
| `429` | Too many requests (rate limit hit) |

---

## 2. REST Endpoints by Module

### Health & System
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | `[PUBLIC]` | Basic API liveness check |
| `GET` | `/ready` | `[PUBLIC]` | Checks PostgreSQL & Redis connectivity |

### Auth, Profile, Addresses & Devices (FCM)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | `[PUBLIC]` | Register account (with explicit allowed role) |
| `POST` | `/auth/login` | `[PUBLIC]` | Login with email/phone + password |
| `POST` | `/auth/refresh` | `[PUBLIC]` | Rotate refresh token & get new access token |
| `POST` | `/auth/logout` | `[AUTH]` | Revoke current refresh token |
| `GET` | `/users/me` | `[AUTH]` | Get logged-in user profile |
| `PATCH` | `/users/me` | `[AUTH]` | Update name/phone/profile |
| `POST` | `/devices/fcm-token` | `[AUTH]` | Save/update Firebase Cloud Messaging device token |
| `DELETE` | `/devices/fcm-token` | `[AUTH]` | Remove device token on logout |
| `GET` | `/addresses` | `[CUSTOMER]` | List saved addresses |
| `POST` | `/addresses` | `[CUSTOMER]` | Add address with Google Maps lat/lng |
| `PATCH` | `/addresses/:id` | `[CUSTOMER]` | Edit or set default address |
| `DELETE` | `/addresses/:id` | `[CUSTOMER]` | Delete address |

### Discovery, Search, Menus & Filters
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/cuisines` | `[PUBLIC]` | List active cuisines & food categories |
| `GET` | `/vendors` | `[PUBLIC]` | Nearby discovery. Query: `lat`, `lng`, `radiusKm`, `vendorType` (`RESTAURANT`\|`CAFE`\|`HOTEL`\|`CLOUD_KITCHEN`\|`MESS`\|`TIFFIN`), `cuisine`, `pureVeg`, `minRating`, `isOpen`, `hasSubscriptions`, `sort` (`distance`\|`rating`\|`prepTime`), `page`, `limit` |
| `GET` | `/vendors/:id` | `[PUBLIC]` | Vendor details, hours, ratings & subscription flag |
| `GET` | `/vendors/:id/menu` | `[PUBLIC]` | Categories, menu items, variants & add-ons |
| `GET` | `/search` | `[PUBLIC]` | Unified search across vendors, dishes, cuisines & tiffin plans |

### Cart & Coupons
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/cart` | `[CUSTOMER]` | Get cart with live server-calculated bill breakdown |
| `POST` | `/cart/items` | `[CUSTOMER]` | Add item (variant + add-ons + qty) |
| `PATCH` | `/cart/items/:itemId` | `[CUSTOMER]` | Update quantity / notes |
| `DELETE` | `/cart/items/:itemId` | `[CUSTOMER]` | Remove item from cart |
| `DELETE` | `/cart` | `[CUSTOMER]` | Clear entire cart |
| `GET` | `/coupons` | `[CUSTOMER]` | List eligible offers/coupons |
| `POST` | `/cart/apply-coupon` | `[CUSTOMER]` | Validate & apply coupon code |
| `DELETE` | `/cart/coupon` | `[CUSTOMER]` | Remove applied coupon |

### Orders & Tracking
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/orders` | `[CUSTOMER]` | Create order from cart (requires `Idempotency-Key`) + create Razorpay payment order |
| `GET` | `/orders` | `[CUSTOMER]` | List customer's past & active orders |
| `GET` | `/orders/:id` | `[CUSTOMER]` | Detailed order receipt, items & event timeline |
| `GET` | `/orders/:id/track` | `[CUSTOMER]` | Live status, rider info, last known GPS & ETA |
| `POST` | `/orders/:id/cancel` | `[CUSTOMER]` | Cancel order (only in allowed pre-prep states) |

### Payments & Razorpay Webhooks
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/payments/razorpay/verify` | `[CUSTOMER]` | Client submits Razorpay `order_id`, `payment_id`, `signature` after modal completes |
| `POST` | `/webhooks/razorpay` | `[RAZORPAY HMAC]` | Trusted server-to-server webhook (`payment.captured`, `payment.failed`, `refund.processed`) |

### Mess & Tiffin Meal Subscriptions
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/subscriptions/plans` | `[PUBLIC]` | Browse weekly/monthly plans (`vendorId`, `lat`, `lng`, `mealSlot`, `foodType`, `planType`) |
| `GET` | `/vendors/:id/daily-menus` | `[PUBLIC]` | View upcoming daily menus (`fromDate`, `toDate`, `mealSlot`) |
| `POST` | `/subscriptions` | `[CUSTOMER]` | Subscribe to a plan & generate Razorpay payment order |
| `GET` | `/subscriptions` | `[CUSTOMER]` | List customer's active, paused & past subscriptions |
| `GET` | `/subscriptions/:id` | `[CUSTOMER]` | Subscription details, remaining meals & skip balance |
| `GET` | `/subscriptions/:id/schedule` | `[CUSTOMER]` | Calendar list of daily `subscription_meals` & menus |
| `POST` | `/subscriptions/:id/pause` | `[CUSTOMER]` | Pause subscription from `pausedFrom` to `pausedUntil` |
| `POST` | `/subscriptions/:id/resume` | `[CUSTOMER]` | Resume paused subscription |
| `POST` | `/subscriptions/:id/meals/:mealId/skip` | `[CUSTOMER]` | Skip one upcoming meal (enforces cutoff time & max skip limit) |

### Restaurant / Business Partner App (`apps/restaurant_app`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/partner/vendors` | `[RESTAURANT]` | Register restaurant/cafe/hotel/cloud kitchen/mess/tiffin |
| `POST` | `/partner/vendors/:id/documents` | `[RESTAURANT]` | Upload KYC docs (FSSAI, GST, PAN, bank proof) |
| `GET` | `/partner/vendors` | `[RESTAURANT]` | List partner's own businesses & approval status |
| `PATCH` | `/partner/vendors/:id/toggle-open` | `[RESTAURANT]` | Open / close store instantly |
| `POST` | `/partner/vendors/:id/categories` | `[RESTAURANT]` | Add menu category |
| `POST` | `/partner/vendors/:id/items` | `[RESTAURANT]` | Add menu item (with variants/add-ons/image) |
| `PATCH` | `/partner/items/:itemId` | `[RESTAURANT]` | Edit price, details, or in-stock toggle |
| `DELETE` | `/partner/items/:itemId` | `[RESTAURANT]` | Soft-delete menu item |
| `POST` | `/partner/vendors/:id/subscription-plans` | `[RESTAURANT]` | Create/update weekly or monthly tiffin plans |
| `POST` | `/partner/vendors/:id/daily-menus` | `[RESTAURANT]` | Publish daily Breakfast/Lunch/Dinner menu |
| `GET` | `/partner/orders` | `[RESTAURANT]` | Incoming & active orders queue |
| `PATCH` | `/partner/orders/:id/accept` | `[RESTAURANT]` | Accept order + set estimated prep time |
| `PATCH` | `/partner/orders/:id/reject` | `[RESTAURANT]` | Reject order with reason (triggers refund flow) |
| `PATCH` | `/partner/orders/:id/status` | `[RESTAURANT]` | Mark `PREPARING` → `READY_FOR_PICKUP` |
| `GET` | `/partner/subscriptions/today` | `[RESTAURANT]` | Exact meal counts to prepare today (excludes skipped & paused!) |
| `GET` | `/partner/earnings` | `[RESTAURANT]` | Earnings summary & payout ledger entries |

### Delivery Partner App (`apps/delivery_app`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/delivery/profile` | `[DELIVERY]` | Register vehicle & license details |
| `POST` | `/delivery/documents` | `[DELIVERY]` | Upload KYC documents |
| `PATCH` | `/delivery/availability` | `[DELIVERY]` | Toggle `isOnline` (`true`/`false`) |
| `GET` | `/delivery/offers` | `[DELIVERY]` | View pending nearby delivery offers |
| `POST` | `/delivery/offers/:deliveryId/accept` | `[DELIVERY]` | Accept delivery atomically (first rider wins!) |
| `POST` | `/delivery/offers/:deliveryId/reject` | `[DELIVERY]` | Decline offer (dispatch tries next nearest rider) |
| `PATCH` | `/delivery/jobs/:deliveryId/status` | `[DELIVERY]` | Update `ARRIVED_AT_RESTAURANT`, `PICKED_UP`, `ARRIVED_AT_CUSTOMER`, `DELIVERED` (requires customer OTP!) |
| `POST` | `/delivery/location` | `[DELIVERY]` | Fallback REST location ping (primary stream is WebSocket) |
| `GET` | `/delivery/jobs/history` | `[DELIVERY]` | Completed trips list |
| `GET` | `/delivery/earnings` | `[DELIVERY]` | Daily/weekly earnings & payout ledger |

### Reviews & Customer Support
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/reviews` | `[CUSTOMER]` | Submit rating/review for a `DELIVERED` order |
| `GET` | `/vendors/:id/reviews` | `[PUBLIC]` | Paginated vendor reviews |
| `POST` | `/support/tickets` | `[AUTH]` | Open support ticket (optional `orderId` or `subscriptionId`) |
| `GET` | `/support/tickets` | `[AUTH]` | List own tickets |
| `GET` | `/support/tickets/:id` | `[AUTH]` | Ticket detail + message history |
| `POST` | `/support/tickets/:id/messages` | `[AUTH]` | Reply inside ticket thread |

### Admin Web Dashboard (`apps/admin_web`)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/admin/dashboard` | `[ADMIN]` | Live KPIs (orders, revenue, subscriptions, online riders, pending KYC) |
| `GET` | `/admin/vendors` | `[ADMIN]` | Filter all vendors & approval queues |
| `PATCH` | `/admin/vendors/:id/approval` | `[ADMIN]` | Approve, reject, or suspend vendor (creates audit log + sends FCM) |
| `GET` | `/admin/delivery-partners` | `[ADMIN]` | List riders & KYC queues |
| `PATCH` | `/admin/delivery-partners/:id/approval` | `[ADMIN]` | Approve, reject, or suspend rider |
| `GET` | `/admin/users` | `[ADMIN]` | Search customers/partners, view status |
| `GET` | `/admin/orders` | `[ADMIN]` | Search all orders & live active map feed |
| `POST` | `/admin/orders/:id/refund` | `[ADMIN]` | Initiate Razorpay refund with reason |
| `GET` | `/admin/subscriptions` | `[ADMIN]` | Oversee active, paused & skipped subscriptions |
| `POST` | `/admin/coupons` | `[ADMIN]` | Create/update platform coupons & offers |
| `GET` | `/admin/payouts/ledger` | `[ADMIN]` | View ledger & record payout settlements |
| `GET` | `/admin/tickets` | `[ADMIN]` | Platform support ticket inbox & status updates |
| `GET` | `/admin/audit-logs` | `[ADMIN]` | Immutable log of admin actions |
| `PATCH` | `/admin/settings/:key` | `[ADMIN]` | Update tax rate, base delivery fee, skip policy, commissions |

---

## 3. Sample Key Request Payloads

### Skip a Subscription Meal (`POST /v1/subscriptions/:id/meals/:mealId/skip`)
```json
{
  "reason": "Travelling out of town"
}
```
Response (`200 OK`):
```json
{
  "success": true,
  "data": {
    "mealId": "meal_uuid",
    "serviceDate": "2026-12-28",
    "mealSlot": "LUNCH",
    "status": "SKIPPED",
    "mealsSkippedTotal": 2,
    "maxSkipMeals": 6,
    "updatedSubscriptionEndDate": "2027-01-27"
  }
}
```

### Rider Delivery Completion (`PATCH /v1/delivery/jobs/:deliveryId/status`)
```json
{
  "status": "DELIVERED",
  "deliveryOtp": "4821"
}
```

---

## 4. Real-Time WebSocket Events (Socket.IO)

**Connection URL:** `ws://localhost:4000` (with JWT passed in `auth: { token }`)

Backend verifies the JWT and places each socket into strictly authorized rooms:
- `order:{orderId}` (only that customer, that vendor, assigned rider, or admin)
- `vendor:{vendorId}` (only owner of that vendor)
- `rider:{deliveryPartnerId}` (only that rider)
- `admin:live` (only `ADMIN`)

| Direction | Event Name | Payload Summary |
| :--- | :--- | :--- |
| Server → Restaurant | `order.new` | `{ orderId, orderNumber, totalMinor, itemsCount }` |
| Server → Customer/Admin | `order.status_updated` | `{ orderId, status, estimatedPrepMins, updatedAt }` |
| Server → Rider | `delivery.offer` | `{ deliveryId, orderId, vendorName, pickupLatLng, dropoffLatLng, distanceKm, earningMinor, expiresAt }` |
| Client (Rider) → Server | `rider.location_ping` | `{ deliveryId, lat, lng, heading, speedKmh, recordedAt }` |
| Server → Customer/Admin | `rider.location_updated` | `{ orderId, lat, lng, heading, speedKmh, recordedAt }` |
| Server → Restaurant | `subscription.meal_count_updated` | `{ vendorId, serviceDate, mealSlot, activeMealCount }` |

---

## 5. FCM Push Notification Payload Schema

```json
{
  "notification": {
    "title": "Order Accepted!",
    "body": "Spice Garden has accepted order #BR-20261226-0001 and started preparing."
  },
  "data": {
    "type": "ORDER_STATUS_UPDATED",
    "orderId": "order_uuid",
    "status": "ACCEPTED",
    "clickAction": "OPEN_ORDER_DETAIL"
  }
}
```

Mobile apps read `data.type` and `data.orderId` so tapping a notification opens the exact relevant screen!

---

## 6. Implemented Initial Endpoints (Step 2 — NestJS Backend)

All routes are served under `/v1/*` with global JWT authentication (`JwtAuthGuard`), RBAC (`RolesGuard`), rate limiting (`ThrottlerGuard`), `ValidationPipe`, Helmet, CORS, and consistent JSON response/error envelopes. Interactive Swagger docs are configured at `/docs`.

| Module | Endpoint | Access | Current State |
| :--- | :--- | :--- | :--- |
| Health | `GET /v1/health` | `[PUBLIC]` | Implemented (liveness) |
| Health | `GET /v1/health/ready` | `[PUBLIC]` | Implemented (`SELECT 1` DB check) |
| Auth | `POST /v1/auth/register` | `[PUBLIC]` | Implemented (bcrypt + JWT pair) |
| Auth | `POST /v1/auth/login` | `[PUBLIC]` | Implemented (bcrypt + JWT pair) |
| Auth | `POST /v1/auth/refresh` | `[PUBLIC]` | Implemented (token rotation) |
| Auth | `POST /v1/auth/logout` | `[AUTH]` | Implemented (revokes hashed token) |
| Users | `GET /v1/users/me` | `[AUTH]` | Implemented (never returns passwordHash) |
| Users | `PATCH /v1/users/me` | `[AUTH]` | Implemented |
| Restaurants | `GET /v1/restaurants` | `[PUBLIC]` | Implemented (approved & active filter) |
| Restaurants | `GET /v1/restaurants/:id` | `[PUBLIC]` | Implemented |
| Categories | `GET /v1/categories` | `[PUBLIC]` | Implemented |
| Menus | `GET /v1/menus/restaurant/:restaurantId` | `[PUBLIC]` | Implemented (includes customizations) |
| Addresses | `GET /v1/addresses`, `POST /v1/addresses`, `DELETE /v1/addresses/:id` | `[CUSTOMER]` | Implemented (ownership-checked) |
| Orders | `GET /v1/orders`, `GET /v1/orders/:id` | `[CUSTOMER]` | Implemented (read own orders/timeline) |
| Payments | `GET /v1/payments/my` | `[CUSTOMER]` | Implemented (history) |
| Payments | `POST /v1/payments/razorpay/order`, `POST /v1/payments/webhooks/razorpay` | `[CUSTOMER]` / `[WEBHOOK]` | Scaffolded (`501 Not Implemented` until Razorpay milestone) |
| Delivery | `GET /v1/delivery/profile`, `PATCH /v1/delivery/availability`, `GET /v1/delivery/assignments` | `[DELIVERY]` | Implemented |
| Subscriptions | `GET /v1/subscriptions/providers`, `GET /v1/subscriptions/providers/:providerId/daily-menus` | `[PUBLIC]` | Implemented |
| Subscriptions | `GET /v1/subscriptions/my` | `[CUSTOMER]` | Implemented |
| Notifications | `GET /v1/notifications`, `POST /v1/notifications/device-token` | `[AUTH]` | Implemented |
| Reviews | `GET /v1/reviews/restaurant/:restaurantId` | `[PUBLIC]` | Implemented |
| Admin | `GET /v1/admin/dashboard` | `[ADMIN]` | Implemented (real DB counts) |

> **Verification Status:** Code is written; runtime tests (`jest`, `test:e2e`, `prisma migrate dev`) are **pending execution** in your terminal.

---

## 7. Step 3 — Complete Authentication, RBAC, Profile & Partner KYC APIs

### Roles & Strict Access Control
- `CUSTOMER` — blocked from `/partner/*`, `/delivery/*`, `/admin/*`
- `RESTAURANT_PARTNER` — accesses only own business profile/documents; starts `PENDING` (never auto-approved)
- `DELIVERY_PARTNER` — accesses only own profile/documents/assignments; starts `PENDING` & cannot go online until `APPROVED`
- `ADMIN` — dedicated login (`POST /v1/auth/admin/login`); **NO public admin signup route**; initial admin created via `pnpm --filter @biteroute/db create-admin`

### Auth, OTP, Password & Session Endpoints
| Method | Endpoint | Access / Rate Limit | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/v1/auth/register` | `[PUBLIC]` (5/min) | Register `CUSTOMER` |
| `POST` | `/v1/auth/partner/register` | `[PUBLIC]` (5/min) | Register `RESTAURANT_PARTNER` (`PENDING`) |
| `POST` | `/v1/auth/delivery/register` | `[PUBLIC]` (5/min) | Register `DELIVERY_PARTNER` (`PENDING`) |
| `POST` | `/v1/auth/login` | `[PUBLIC]` (10/min) | Non-admin login (lockout after 5 failures) |
| `POST` | `/v1/auth/admin/login` | `[PUBLIC]` (5/min) | Dedicated `ADMIN` login |
| `POST` | `/v1/auth/otp/request` | `[PUBLIC]` (3/min) | Generate hashed 6-digit OTP (Mailpit/SMTP or SMS gate) |
| `POST` | `/v1/auth/otp/verify` | `[PUBLIC]` (5/min) | Verify OTP & mark email/phone verified |
| `POST` | `/v1/auth/forgot-password` | `[PUBLIC]` (3/min) | Request `PASSWORD_RESET` OTP |
| `POST` | `/v1/auth/reset-password` | `[PUBLIC]` (5/min) | Reset password + revoke ALL active sessions |
| `POST` | `/v1/auth/refresh` | `[PUBLIC]` | Rotate opaque hashed refresh token |
| `POST` | `/v1/auth/logout` | `[AUTH]` | Revoke current or all sessions |
| `GET` | `/v1/auth/sessions` | `[AUTH]` | List active login sessions |
| `DELETE` | `/v1/auth/sessions/:sessionId` | `[AUTH]` | Revoke one session |

### Profile, Address, Partner, Delivery & Admin Approval Endpoints
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` / `PATCH` | `/v1/users/me` | `[AUTH]` | View/update profile (email/phone change resets verification) |
| `PATCH` | `/v1/users/me/change-password` | `[AUTH]` | Verify current password, update hash & revoke sessions |
| `GET` / `POST` / `PATCH /:id` / `DELETE /:id` | `/v1/addresses` | `[CUSTOMER]` | Full saved address CRUD |
| `GET` / `PATCH` | `/v1/partner/profile` | `[RESTAURANT_PARTNER]` | Own business profile & approval status |
| `POST` / `GET` | `/v1/partner/documents` | `[RESTAURANT_PARTNER]` | Submit/list business KYC docs |
| `GET` / `PATCH` | `/v1/delivery/profile` | `[DELIVERY_PARTNER]` | Own vehicle/license & approval status |
| `POST` / `GET` | `/v1/delivery/documents` | `[DELIVERY_PARTNER]` | Submit/list rider KYC docs |
| `PATCH` | `/v1/delivery/availability` | `[DELIVERY_PARTNER]` | Go online (requires `APPROVED` status) |
| `GET` | `/v1/admin/partners/pending` | `[ADMIN]` | Pending restaurant partner queue |
| `PATCH` | `/v1/admin/partners/:partnerId/approval` | `[ADMIN]` | Approve/reject/suspend restaurant partner |
| `GET` | `/v1/admin/delivery-partners/pending` | `[ADMIN]` | Pending delivery partner queue |
| `PATCH` | `/v1/admin/delivery-partners/:partnerId/approval` | `[ADMIN]` | Approve/reject/suspend delivery partner |
| `PATCH` | `/v1/admin/documents/:documentId/review` | `[ADMIN]` | Verify or reject submitted KYC doc |

### Example Request & Response — Restaurant Partner Registration
Request (`POST /v1/auth/partner/register`):
```json
{
  "fullName": "Meera Nair",
  "email": "meera@kitchen.com",
  "password": "StrongPassword@123",
  "businessName": "Meera Home Kitchen",
  "fssaiNumber": "11223344556677"
}
```
Response (`201 Created`):
```json
{
  "success": true,
  "data": {
    "user": { "id": "uuid", "fullName": "Meera Nair", "role": "RESTAURANT_PARTNER", "isVerified": false },
    "partner": { "id": "uuid", "businessName": "Meera Home Kitchen", "approvalStatus": "PENDING" },
    "tokens": { "accessToken": "<jwt>", "refreshToken": "<opaque>", "expiresIn": "15m" }
  }
}
```
*(Passwords, password hashes, OTPs, and refresh token hashes are NEVER returned or logged.)*

---

## 8. Step 4 Backend Additions — Cart, Coupons, Orders & Search

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/cart` | `[CUSTOMER]` | Server-calculated cart (subtotal, discount, 5% GST, delivery fee, platform fee, total) |
| `POST` | `/v1/cart/items` | `[CUSTOMER]` | Add menu item + validated customization IDs |
| `PATCH` / `DELETE` | `/v1/cart/items/:itemId` | `[CUSTOMER]` | Update qty (`0` deletes) or remove item |
| `DELETE` | `/v1/cart` | `[CUSTOMER]` | Clear cart |
| `POST` / `DELETE` | `/v1/cart/apply-coupon` / `/v1/cart/coupon` | `[CUSTOMER]` | Validate & apply/remove coupon |
| `GET` | `/v1/coupons` | `[CUSTOMER]` | List active non-expired coupons |
| `POST` | `/v1/orders` | `[CUSTOMER]` | Create real order from cart (`PENDING_PAYMENT`; requires `Idempotency-Key`; never fakes payment) |
| `POST` | `/v1/orders/:id/cancel` | `[CUSTOMER]` | Cancel eligible order & log `OrderEvent` |
| `POST` | `/v1/orders/:id/reorder` | `[CUSTOMER]` | Copy available past order items back to cart |
| `GET` | `/v1/restaurants/search-foods` | `[PUBLIC]` | Search dishes across approved restaurants |
| `GET` | `/v1/restaurants?...` | `[PUBLIC]` | Extended with `search`, `minRating`, `maxPrepTime`, `isOpen`, `sort` |

---

## 9. Step 5 — Restaurant Partner Operations APIs (`/v1/partner/*`)

All routes strictly require `RESTAURANT_PARTNER` role and verify ownership of the target restaurant, menu item, offer, order, or mess provider.

- **Profile & Payouts:** `GET/PATCH /partner/profile`, `PATCH /partner/profile/bank-details`, `POST/GET /partner/documents`, `GET /partner/dashboard`, `GET /partner/reports/sales?range=daily|weekly|monthly`, `GET /partner/payouts`
- **Outlets:** `GET/POST /partner/restaurants` (`PENDING`), `PATCH /partner/restaurants/:restaurantId`
- **Orders (State Machine):** `GET /partner/orders`, `PATCH /partner/orders/:orderId/accept`, `PATCH /partner/orders/:orderId/reject`, `PATCH /partner/orders/:orderId/status` (`ACCEPTED`→`PREPARING`→`READY_FOR_PICKUP`→`PICKED_UP`)
- **Menu:** `GET/POST /partner/restaurants/:restaurantId/categories`, `POST /partner/restaurants/:restaurantId/items`, `PATCH/DELETE /partner/items/:itemId`
- **Offers:** `GET/POST /partner/offers`, `PATCH /partner/offers/:couponId`
- **Mess & Tiffin:** `GET/POST /partner/mess-providers` (`PENDING`), `POST /partner/mess-providers/:providerId/meal-plans`, `POST /partner/mess-providers/:providerId/subscription-plans`, `POST/GET /partner/mess-providers/:providerId/daily-menus`

---

## 10. Step 6 — Delivery Partner APIs (`/v1/delivery/*`) & Customer Tracking

All `/delivery/*` routes strictly require `DELIVERY_PARTNER`. Going online, listing offers, and accepting offers additionally require `approvalStatus = APPROVED`.
- `GET/PATCH /delivery/profile`, `PATCH /delivery/profile/bank-details` (masked), `PATCH /delivery/location-consent`
- `POST/GET /delivery/documents`
- `PATCH /delivery/availability` (requires `APPROVED` + `locationConsentGranted = true`)
- `GET /delivery/dashboard`, `GET /delivery/offers`, `POST /delivery/offers/:assignmentId/accept` (atomic DB update preventing duplicate assignment → `409 Conflict`), `POST /delivery/offers/:assignmentId/reject`
- `PATCH /delivery/assignments/:assignmentId/arrived`, `.../pickup`, `.../complete` (strict customer OTP verification required!), `.../fail`
- `POST /delivery/location` (requires consent + online status)
- `GET /delivery/earnings?range=daily|weekly|monthly` (estimated vs confirmed payouts separated), `GET /delivery/assignments`
- **Customer-safe tracking:** `GET /v1/orders/:id/track` (exposes only rider first name, vehicleType, currentLat, currentLng, lastLocationAt)

---

## 11. Step 7 — Admin Web Dashboard APIs (`/v1/admin/*`, `ADMIN` role only)

Every mutation writes an immutable entry to `admin_audit_logs`.
- **Overview & Financials:** `GET /admin/dashboard` (separates `grossOrderValue`, `restaurantPayable`, `deliveryCharges`, `commissionEarned`, `platformFees`, `platformRevenue`)
- **Customers:** `GET /admin/customers?search=`, `PATCH /admin/users/:userId/status`
- **Restaurants & Partners:** `GET /admin/restaurants`, `PATCH /admin/restaurants/:restaurantId/approval`, `PATCH /admin/restaurants/:restaurantId/commission`, `GET /admin/partners/pending`, `PATCH /admin/partners/:partnerId/approval`, `PATCH /admin/documents/:documentId/review`
- **Delivery Partners:** `GET /admin/delivery-partners`, `GET /admin/delivery-partners/pending`, `PATCH /admin/delivery-partners/:partnerId/approval`
- **Orders, Payments & Subscriptions:** `GET /admin/orders`, `GET /admin/payments`, `GET /admin/subscriptions`, `PATCH /admin/mess-providers/:providerId/approval`
- **Coupons, Content, Support, Settings & Audit:** `GET/POST /admin/coupons`, `PATCH /admin/coupons/:couponId`, `GET/POST /admin/banners`, `GET /admin/tickets`, `PATCH /admin/tickets/:ticketId`, `GET /admin/settings`, `PATCH /admin/settings/:key`, `GET /admin/audit-logs`

---

## 12. Step 8 — Media Upload, Category/Customization CRUD, Verification History & Moderation

- **Media / Object Storage (`[AUTH]`):** `POST /v1/media/upload-slot` (JPEG/PNG/WebP max 5 MB; private KYC PDF/JPG/PNG max 10 MB; UUID keys; no DB blobs), `GET /v1/media/my`, `DELETE /v1/media/:id`
- **Partner Menu Enhancements (`[RESTAURANT_PARTNER]`):** `PATCH/DELETE /v1/partner/categories/:categoryId`, `PATCH /v1/partner/restaurants/:restaurantId/categories/reorder`, `POST /v1/partner/items/:itemId/customizations`, `GET /v1/partner/restaurants/:restaurantId/verification-history`, server-side `discountedPrice < basePrice` check
- **Admin Menu Moderation (`[ADMIN]`):** `GET /v1/admin/restaurants/:restaurantId/menu`, `PATCH /v1/admin/menu-items/:itemId/moderate`
- **Customer Discovery & Cart Sync:** `?cuisine=`, `?page=`, `?limit=` pagination on `GET /v1/restaurants`; hides unapproved/removed items; `CartService` honors valid `discountedPrice` and blocks temporarily closed restaurants

---

## 13. Step 9 — End-to-End Cart, Checkout, Pricing, Dispatch & Notification Enhancements

- **Single-restaurant cart guard:** `POST /v1/cart/items` throws `409 Conflict` when adding from a different restaurant unless `replaceCart: true`.
- **Configurable pricing:** `CartService` reads `platform_settings` (`pricing_config`: `{ taxRatePercent, baseDeliveryFee, freeDeliveryThreshold, platformFee }`).
- **Delivery radius enforcement:** `POST /v1/orders` computes Haversine distance (`calculateDistanceKm`) and rejects addresses outside `branch.deliveryRadiusKm`.
- **Auto-dispatch:** Marking an order `READY_FOR_PICKUP` automatically upserts `DeliveryAssignment` (`SEARCHING_RIDER`).
- **Notification events:** `NotificationsService` persists real rows in `notifications` on `ORDER_PLACED`, `ORDER_ACCEPTED`, `ORDER_REJECTED`, `ORDER_PREPARING`, `ORDER_READY_FOR_PICKUP`, and `ORDER_PICKED_UP`.
- **Refund visibility:** `GET /v1/orders/:id` now includes `payment.refunds`.

---

## 14. Step 10 — Razorpay Payment Integration, Webhooks, COD & Refunds

- `POST /v1/payments/razorpay/order` (`[CUSTOMER]`) — creates Razorpay order in **paise**, returns **public `keyId` only**
- `POST /v1/payments/razorpay/verify` (`[CUSTOMER]`) — timing-safe HMAC-SHA256 verification, idempotent transaction (`CAPTURED` + Order `PLACED`)
- `POST /v1/payments/cod` (`[CUSTOMER]`) — only allowed when `platform_settings.cod_config.enabled === true` & within `maxOrderAmount`
- `POST /v1/payments/webhooks/razorpay` (`[RAW-BODY HMAC]`) — handles `payment.captured`, `order.paid`, `payment.failed`, `refund.processed` idempotently via `webhook_events`
- `POST /v1/payments/:paymentId/refund` (`[ADMIN]`) — calls Razorpay Refund API, stores `refunds` (`INITIATED`), logs `admin_audit_logs`

### Marketplace Settlements Note
Standard **Razorpay Payment Gateway** settles collected money into **BiteRoute's merchant bank account**. Automatic splits/transfers to restaurants and delivery partners require enabling **Razorpay Route** (additional KYC/marketplace approval) or **RazorpayX Payouts**.

---

## 15. Step 11 — Real-Time Tracking & Google Maps Endpoints

- `GET /v1/tracking/order/:orderId` (`[AUTH]` — owner/partner/assigned rider/admin only)
- `GET /v1/tracking/route-eta?originLat=&originLng=&destLat=&destLng=` (`[AUTH]` — backend Google Maps Directions proxy; returns `503` if key missing)
- `GET /v1/tracking/admin/active` (`[ADMIN]` — approximate live coords ~110m precision + delay flags)
- **Socket.IO Events:** `join:order`, `join:admin-live`, `rider:location` (inbound, rider only), `rider.location_updated` (outbound to authorized room)

---

## 16. Step 12 — Full Mess, Tiffin & Meal Subscription Marketplace APIs

- **Customer Discovery (`[PUBLIC]`):** `GET /v1/subscriptions/providers?city=&pureVeg=&durationType=`, `GET /v1/subscriptions/providers/:providerId/daily-menus`
- **Customer Subscriptions (`[CUSTOMER]`):** `POST /v1/subscriptions` (`PENDING_PAYMENT` until verified!), `GET /v1/subscriptions/my`, `GET /v1/subscriptions/:id/schedule`, `POST /v1/subscriptions/:id/meals/:mealId/skip` (server-time cutoff & duplicate check), `POST /v1/subscriptions/:id/pause`, `POST /v1/subscriptions/:id/resume`
- **Payment Activation (`[ADMIN]`):** `POST /v1/subscriptions/:id/activate` (verifies `CAPTURED` + `signatureVerified` payment!)
- **Provider Management (`[RESTAURANT_PARTNER]`):** `GET /v1/subscriptions/partner/dashboard/:providerId`, `POST /v1/subscriptions/partner/:providerId/holidays`, `POST /v1/subscriptions/partner/:providerId/generate-daily-orders` (idempotent!)
- **Admin Plan Approval (`[ADMIN]`):** `PATCH /v1/subscriptions/admin/plans/:planId/approval` (audited)

---

## 17. Step 13 — Notifications Preferences, Referrals, Reward Credits & Marketing Analytics

- **Notifications (`[AUTH]`):** `GET /v1/notifications`, `PATCH /v1/notifications/:id/read`, `GET/PATCH /v1/notifications/preferences`, `POST /v1/notifications/device-token` (promo/offer alerts strictly opt-in!)
- **Loyalty & Referrals:** `GET /v1/loyalty/referral-code`, `POST /v1/loyalty/referrals/apply` (blocks self/duplicate referrals), `GET /v1/loyalty/referrals/my`, `GET /v1/loyalty/wallet` (non-cashable promotional credits ledger)
- **Admin Marketing (`[ADMIN]`):** `GET /v1/loyalty/admin/marketing-summary`, `GET /v1/loyalty/admin/segments` (real DB queries only)

---

## 18. Step 14 — Reviews, Moderation, Support Tickets & Threaded Chat APIs

- **Reviews (`apps/api/src/modules/reviews/`):**
  - `GET /v1/reviews/restaurant/:restaurantId` (`[PUBLIC]`)
  - `POST /v1/reviews` (`[CUSTOMER]` — `DELIVERED` orders only, unique per order)
  - `PATCH /v1/reviews/:reviewId` (`[CUSTOMER]` — max 2 edits)
  - `POST /v1/reviews/:reviewId/reply` (`[RESTAURANT_PARTNER]` — own restaurant only; cannot delete/modify customer ratings)
  - `POST /v1/reviews/:reviewId/report` (`[AUTH]`)
  - `GET /v1/reviews/admin/reports` & `PATCH /v1/reviews/admin/:reviewId/moderate` (`[ADMIN]` — audited)
- **Support (`apps/api/src/modules/support/`):**
  - `POST /v1/support/tickets`, `GET /v1/support/tickets/my`, `GET /v1/support/tickets/:ticketId` (**internal notes hidden from non-admins**), `POST /v1/support/tickets/:ticketId/messages`
  - `PATCH /v1/support/admin/tickets/:ticketId/transition` (`[ADMIN]`), `GET /v1/support/admin/analytics` (`[ADMIN]`)
