# BiteRoute — Database Design (PostgreSQL + PostGIS + Prisma ORM)

> This document describes every table, relationship, constraint, and indexing decision for **BiteRoute** before we write `schema.prisma` in **Milestone 3**.

---

## 1. Core Database Design Rules

1. **Primary Keys:** UUID (`uuid`) for all public-facing records so IDs cannot be guessed sequentially (e.g., `orders/1`, `orders/2`).
2. **Money as Integers:** Every price, fee, discount, tax, and payout is stored in **paise** (INR minor units, integer `Int` or `BigInt` — e.g., ₹249.50 = `24950`). Never use floating-point numbers (`Float`) for money!
3. **Timestamps in UTC:** All tables include `created_at` and `updated_at` in UTC; apps convert to local IST (`+05:30`) for display.
4. **Price Snapshots:** `order_items` copy the item name, variant, and unit price at checkout so future menu edits never rewrite old order history.
5. **Immutable Audit Trails:** `order_events`, `payout_ledger`, and `audit_logs` are append-only (never overwritten or deleted).
6. **Soft Deletes:** Core entities (`users`, `vendors`, `menu_items`, `coupons`) use `deleted_at` instead of hard `DELETE` so historical orders remain valid.
7. **Location Queries:** Vendors, addresses, and rider coordinates store `latitude` and `longitude` (`Decimal` / PostGIS `geography(Point, 4326)`) with spatial (`GIST`) indexes for fast radius searches like *"mess services within 4 km"*.

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USER ||--o{ REFRESH_TOKEN : owns
    USER ||--o{ DEVICE_TOKEN : registers
    USER ||--o{ ADDRESS : saves
    USER ||--o{ VENDOR : owns
    USER ||--o| DELIVERY_PARTNER : registers_as
    USER ||--o{ ORDER : places
    USER ||--o{ SUBSCRIPTION : subscribes
    USER ||--o{ REVIEW : writes
    USER ||--o{ SUPPORT_TICKET : opens

    VENDOR ||--o{ VENDOR_DOCUMENT : uploads
    VENDOR ||--o{ VENDOR_HOUR : defines
    VENDOR ||--o{ VENDOR_CUISINE : tagged
    CUISINE ||--o{ VENDOR_CUISINE : groups
    VENDOR ||--o{ MENU_CATEGORY : contains
    MENU_CATEGORY ||--o{ MENU_ITEM : contains
    MENU_ITEM ||--o{ MENU_ITEM_VARIANT : offers
    MENU_ITEM ||--o{ MENU_ITEM_ADDON : offers

    VENDOR ||--o{ SUBSCRIPTION_PLAN : offers
    SUBSCRIPTION_PLAN ||--o{ SUBSCRIPTION : instantiated_as
    VENDOR ||--o{ SUBSCRIPTION_DAILY_MENU : publishes
    SUBSCRIPTION ||--o{ SUBSCRIPTION_MEAL : schedules

    USER ||--o| CART : has
    CART ||--o{ CART_ITEM : contains
    COUPON ||--o{ COUPON_USAGE : tracked_in

    ORDER ||--|{ ORDER_ITEM : includes
    ORDER ||--o{ ORDER_EVENT : logs
    ORDER ||--o| PAYMENT : paid_by
    PAYMENT ||--o{ REFUND : refunded_via
    ORDER ||--o| DELIVERY : fulfilled_by
    DELIVERY_PARTNER ||--o{ DELIVERY : handles
    DELIVERY_PARTNER ||--o{ DELIVERY_DOCUMENT : uploads
    DELIVERY ||--o{ RIDER_LOCATION_LOG : records

    SUPPORT_TICKET ||--o{ SUPPORT_MESSAGE : contains
    VENDOR ||--o{ PAYOUT_LEDGER : earns
    DELIVERY_PARTNER ||--o{ PAYOUT_LEDGER : earns
```

---

## 3. Table-by-Table Schema Specification

### A. Identity, Auth & Devices

| Table | Key Columns | Purpose & Constraints |
| :--- | :--- | :--- |
| **`users`** | `id` (PK), `full_name`, `email` (unique, nullable), `phone` (unique, nullable), `password_hash`, `role` (`CUSTOMER` \| `RESTAURANT_OWNER` \| `DELIVERY_PARTNER` \| `ADMIN`), `is_active`, `is_verified`, `deleted_at` | Central account table for all 4 apps. Enforce at least one of `email` or `phone`. Index on `(role, is_active)`. |
| **`refresh_tokens`** | `id` (PK), `user_id` (FK), `token_hash` (unique), `device_info`, `expires_at`, `revoked_at` | Stores hashed refresh tokens so logout / password reset immediately revokes access. |
| **`device_tokens`** | `id` (PK), `user_id` (FK), `fcm_token` (unique), `platform` (`ANDROID` \| `IOS` \| `WEB`), `app_type` (`CUSTOMER` \| `RESTAURANT` \| `DELIVERY` \| `ADMIN`), `last_active_at` | Maps each user & specific app to their Firebase Cloud Messaging token for push notifications. |
| **`addresses`** | `id` (PK), `user_id` (FK), `label` (`Home`/`Work`/`Other`), `address_line1`, `address_line2`, `landmark`, `city`, `state`, `postal_code`, `lat`, `lng`, `is_default` | Saved delivery addresses with Google Maps coordinates. |

### B. Vendors (Restaurants, Cafes, Hotels, Cloud Kitchens, Mess & Tiffin)

| Table | Key Columns | Purpose & Constraints |
| :--- | :--- | :--- |
| **`vendors`** | `id` (PK), `owner_id` (FK → `users`), `name`, `slug` (unique), `vendor_type` (`RESTAURANT` \| `CAFE` \| `HOTEL` \| `CLOUD_KITCHEN` \| `MESS` \| `TIFFIN`), `description`, `logo_url`, `banner_url`, `address_text`, `city`, `lat`, `lng`, `geom` (PostGIS Point), `delivery_radius_km`, `is_pure_veg`, `is_open`, `accepts_subscriptions`, `avg_rating`, `rating_count`, `prep_time_mins`, `commission_bps` (basis points, e.g. `1500` = 15%), `approval_status` (`PENDING` \| `UNDER_REVIEW` \| `APPROVED` \| `REJECTED` \| `SUSPENDED`), `rejection_reason`, `deleted_at` | Unified vendor table covering all food business types. Spatial `GIST` index on `geom`, btree index on `(approval_status, vendor_type, is_open)`. |
| **`vendor_documents`** | `id` (PK), `vendor_id` (FK), `doc_type` (`FSSAI` \| `GST` \| `PAN` \| `BANK_PROOF` \| `SHOP_LICENSE`), `file_url`, `status` (`PENDING` \| `VERIFIED` \| `REJECTED`), `verified_by` (FK → `users`), `verified_at` | KYC/compliance documents stored privately in S3/MinIO, reviewed in Admin Dashboard. |
| **`cuisines`** | `id` (PK), `name` (unique), `slug` (unique), `icon_url`, `sort_order`, `is_active` | Master cuisines list (e.g., North Indian, South Indian, Chinese, Healthy, Home-Style). |
| **`vendor_cuisines`** | `vendor_id` (PK, FK), `cuisine_id` (PK, FK) | Many-to-many link between vendors and cuisines. |
| **`vendor_hours`** | `id` (PK), `vendor_id` (FK), `day_of_week` (`0–6`), `open_time`, `close_time`, `is_closed` | Daily operating hours schedule. Unique `(vendor_id, day_of_week, open_time)`. |

### C. Menus, Variants & Add-ons

| Table | Key Columns | Purpose & Constraints |
| :--- | :--- | :--- |
| **`menu_categories`** | `id` (PK), `vendor_id` (FK), `name`, `description`, `sort_order`, `is_active` | Menu sections (e.g., Starters, Thalis, Beverages). |
| **`menu_items`** | `id` (PK), `vendor_id` (FK), `category_id` (FK), `name`, `description`, `image_url`, `base_price_minor` (Int paise), `food_type` (`VEG` \| `NON_VEG` \| `EGG`), `is_available`, `is_recommended`, `prep_time_mins`, `sort_order`, `deleted_at` | Dish catalog. Index on `(vendor_id, is_available)`. Text search index on `name` & `description`. |
| **`menu_item_variants`** | `id` (PK), `menu_item_id` (FK), `name` (e.g., `Half`, `Full`, `Large`), `price_delta_minor` (Int), `is_default`, `is_available` | Portion/size options. |
| **`menu_item_addons`** | `id` (PK), `menu_item_id` (FK), `group_name` (e.g., `Extras`), `name` (e.g., `Extra Butter`), `price_minor` (Int), `is_available` | Optional extras added to a dish. |

### D. Cart & Coupons

| Table | Key Columns | Purpose & Constraints |
| :--- | :--- | :--- |
| **`carts`** | `id` (PK), `user_id` (unique, FK), `vendor_id` (FK, nullable), `coupon_code` (nullable), `notes` | One active cart per customer (enforces single-vendor checkout cleanly; switching vendors asks to clear cart). |
| **`cart_items`** | `id` (PK), `cart_id` (FK), `menu_item_id` (FK), `variant_id` (FK, nullable), `selected_addon_ids` (JSONB), `quantity` (Int > 0), `special_instructions` | Line items inside active cart. |
| **`coupons`** | `id` (PK), `code` (unique uppercase), `title`, `description`, `discount_type` (`PERCENTAGE` \| `FLAT`), `discount_value` (Int), `max_discount_minor` (Int, nullable), `min_order_minor` (Int), `vendor_id` (FK, nullable = platform-wide), `applies_to` (`ORDER` \| `SUBSCRIPTION` \| `BOTH`), `starts_at`, `ends_at`, `total_usage_limit`, `per_user_limit`, `is_active`, `deleted_at` | Flexible coupon & offer engine for both food orders and meal subscriptions. |
| **`coupon_usages`** | `id` (PK), `coupon_id` (FK), `user_id` (FK), `order_id` (FK, nullable), `subscription_id` (FK, nullable), `discount_applied_minor` (Int), `used_at` | Prevents exceeding per-user or global usage limits inside DB transactions. |

### E. Orders, Audit Events, Payments & Refunds

| Table | Key Columns | Purpose & Constraints |
| :--- | :--- | :--- |
| **`orders`** | `id` (PK), `order_number` (unique human-readable e.g. `BR-20261226-0001`), `customer_id` (FK), `vendor_id` (FK), `address_id` (FK, nullable), `delivery_address_snapshot` (JSONB), `subscription_meal_id` (FK, nullable), `status` (`OrderStatus`), `subtotal_minor`, `tax_minor`, `delivery_fee_minor`, `platform_fee_minor`, `discount_minor`, `total_minor`, `coupon_code`, `idempotency_key` (unique, nullable), `delivery_otp` (4-digit hash/code), `estimated_prep_mins`, `customer_notes`, `placed_at`, `delivered_at`, `cancelled_at`, `cancel_reason` | Core order record. Every monetary column is integer paise. Index on `(customer_id, created_at)`, `(vendor_id, status)`, `(status, created_at)`. |
| **`order_items`** | `id` (PK), `order_id` (FK), `menu_item_id` (FK, nullable), `item_name_snapshot`, `variant_name_snapshot`, `addons_snapshot` (JSONB), `unit_price_minor`, `quantity`, `line_total_minor` | Immutable price/name snapshot captured at order time. |
| **`order_events`** | `id` (PK), `order_id` (FK), `from_status`, `to_status`, `actor_id` (FK → `users`, nullable), `actor_role`, `note`, `created_at` | **Append-only** timeline of every order transition for disputes & analytics. |
| **`payments`** | `id` (PK), `order_id` (FK, nullable), `subscription_id` (FK, nullable), `user_id` (FK), `provider` (`RAZORPAY`), `provider_order_id` (unique), `provider_payment_id` (unique, nullable), `amount_minor`, `currency` (`INR`), `status` (`PaymentStatus`), `method` (e.g. `upi`/`card`), `signature_verified` (Boolean), `raw_webhook_payload` (JSONB), `captured_at` | Supports both on-demand orders and subscriptions. Webhook events must be idempotent on `provider_payment_id`. |
| **`refunds`** | `id` (PK), `payment_id` (FK), `provider_refund_id` (unique, nullable), `amount_minor`, `reason`, `status` (`INITIATED` \| `PROCESSED` \| `FAILED`), `initiated_by` (FK → `users`), `processed_at` | Full or partial refund history. |

### F. Delivery Partners & Live Tracking

| Table | Key Columns | Purpose & Constraints |
| :--- | :--- | :--- |
| **`delivery_partners`** | `id` (PK), `user_id` (unique, FK), `vehicle_type` (`BICYCLE` \| `SCOOTER` \| `BIKE` \| `EV`), `vehicle_number`, `license_number`, `approval_status`, `is_online`, `current_lat`, `current_lng`, `last_location_at`, `avg_rating`, `rating_count`, `active_order_count` | Rider profile, KYC status, online flag & latest known coordinates (hot updates live in Redis Geo, synced periodically here). |
| **`delivery_documents`** | `id` (PK), `delivery_partner_id` (FK), `doc_type` (`DRIVING_LICENSE` \| `AADHAAR_OR_ID` \| `RC` \| `BANK_PROOF`), `file_url`, `status`, `verified_by`, `verified_at` | Private KYC docs reviewed by Admin. |
| **`deliveries`** | `id` (PK), `order_id` (unique, FK), `delivery_partner_id` (FK, nullable), `status` (`DeliveryStatus`), `offer_expires_at`, `assigned_at`, `picked_up_at`, `delivered_at`, `distance_km`, `rider_earning_minor`, `otp_verified_at` | Links an order to the rider fulfilling it. Unique constraint on `order_id` ensures only one active delivery record per order. |
| **`rider_location_logs`** | `id` (PK), `delivery_id` (FK), `delivery_partner_id` (FK), `lat`, `lng`, `heading`, `speed_kmh`, `recorded_at` | Throttled breadcrumbs (e.g., saved every 15–30s or on key events; real-time 3s pings broadcast from Redis) for route audit & dispute resolution. |

### G. Mess & Tiffin Meal Subscriptions

| Table | Key Columns | Purpose & Constraints |
| :--- | :--- | :--- |
| **`subscription_plans`** | `id` (PK), `vendor_id` (FK), `name` (e.g., `"Home-Style Lunch Monthly"`), `plan_type` (`TRIAL` \| `WEEKLY` \| `MONTHLY`), `duration_days` (e.g., `7`, `30`), `meal_slots` (Array of `BREAKFAST` \| `LUNCH` \| `DINNER`), `price_minor` (Int), `food_type` (`VEG` \| `NON_VEG` \| `MIXED`), `max_skip_meals` (Int), `skip_cutoff_minutes` (Int before slot start), `delivery_days_of_week` (Array e.g. Mon–Sat), `slot_start_times` (JSONB), `is_active` | Defines what weekly/monthly tiffin plans a Mess/Tiffin partner sells, including skip limits and cutoff rules. |
| **`subscription_daily_menus`** | `id` (PK), `vendor_id` (FK), `menu_date` (`Date`), `meal_slot` (`BREAKFAST` \| `LUNCH` \| `DINNER`), `title` (e.g., `"Paneer Masala Thali"`), `items_description`, `image_url`, `food_type`, `calories_est` (nullable), `is_published` | What the partner is cooking each day! Unique `(vendor_id, menu_date, meal_slot)`. |
| **`subscriptions`** | `id` (PK), `subscription_number` (unique), `customer_id` (FK), `vendor_id` (FK), `plan_id` (FK), `address_id` (FK), `address_snapshot` (JSONB), `status` (`PENDING_PAYMENT` \| `ACTIVE` \| `PAUSED` \| `CANCELLED` \| `EXPIRED`), `start_date`, `end_date`, `paused_from` (nullable), `paused_until` (nullable), `total_meals_included`, `meals_delivered`, `meals_skipped`, `max_skip_meals`, `price_paid_minor`, `coupon_code`, `created_at` | Active customer subscription linking a paid plan to daily scheduled meals. |
| **`subscription_meals`** | `id` (PK), `subscription_id` (FK), `vendor_id` (FK), `service_date` (`Date`), `meal_slot` (`BREAKFAST` \| `LUNCH` \| `DINNER`), `daily_menu_id` (FK, nullable), `status` (`SCHEDULED` \| `SKIPPED` \| `PAUSED` \| `PREPARING` \| `OUT_FOR_DELIVERY` \| `DELIVERED` \| `CANCELLED`), `order_id` (FK, nullable), `skip_reason`, `skipped_at` | **One row per scheduled meal.** Unique `(subscription_id, service_date, meal_slot)`. Gives vendors an exact daily kitchen count (`COUNT(*) WHERE status = 'SCHEDULED'`) and powers pause/resume/skip cleanly! |

### H. Reviews, Support, Finance & Platform Admin

| Table | Key Columns | Purpose & Constraints |
| :--- | :--- | :--- |
| **`reviews`** | `id` (PK), `order_id` (unique, FK), `customer_id` (FK), `vendor_id` (FK), `delivery_partner_id` (FK, nullable), `vendor_rating` (`1–5`), `delivery_rating` (`1–5`, nullable), `comment`, `photo_urls` (JSONB), `is_visible`, `created_at` | Verified ratings — only customers with a `DELIVERED` order can submit a review. |
| **`support_tickets`** | `id` (PK), `ticket_number` (unique), `user_id` (FK), `order_id` (FK, nullable), `subscription_id` (FK, nullable), `category` (`MISSING_ITEM` \| `LATE_DELIVERY` \| `PAYMENT` \| `SUBSCRIPTION` \| `QUALITY` \| `OTHER`), `subject`, `status` (`OPEN` \| `IN_PROGRESS` \| `WAITING_ON_USER` \| `RESOLVED` \| `CLOSED`), `priority` (`LOW` \| `MEDIUM` \| `HIGH`), `assigned_admin_id` (FK, nullable), `resolved_at` | Customer, restaurant, or rider help requests. |
| **`support_messages`** | `id` (PK), `ticket_id` (FK), `sender_id` (FK → `users`), `sender_role`, `message`, `attachment_url`, `created_at` | Threaded chat inside each support ticket. |
| **`payout_ledger`** | `id` (PK), `party_type` (`VENDOR` \| `DELIVERY_PARTNER` \| `PLATFORM`), `vendor_id` (FK, nullable), `delivery_partner_id` (FK, nullable), `order_id` (FK, nullable), `subscription_id` (FK, nullable), `entry_type` (`CREDIT` \| `DEBIT`), `category` (`ORDER_EARNING` \| `COMMISSION` \| `DELIVERY_FEE` \| `PAYOUT` \| `REFUND_CLAWBACK` \| `ADJUSTMENT`), `amount_minor` (Int > 0), `balance_after_minor` (Int), `description`, `created_at` | **Append-only accounting ledger** so earnings and payouts are always auditable down to the last paisa. |
| **`notifications`** | `id` (PK), `user_id` (FK), `title`, `body`, `type`, `data` (JSONB), `is_read`, `sent_via_fcm`, `created_at` | Persistent in-app notification inbox backing FCM pushes. |
| **`audit_logs`** | `id` (PK), `actor_id` (FK → `users`), `action` (e.g. `VENDOR_APPROVED`), `entity_type`, `entity_id`, `metadata` (JSONB), `ip_address`, `created_at` | Immutable log of sensitive admin actions. |
| **`platform_settings`** | `key` (PK), `value` (JSONB), `description`, `updated_by`, `updated_at` | Configurable values like default tax %, base delivery fee, default commission, and skip-meal policy (`EXTEND_END_DATE` vs `CREDIT`). |

---

## 4. Critical Transaction & Integrity Rules

1. **Rider Offer Acceptance (Prevent Double Assignment):**
   ```sql
   -- Runs inside a Prisma transaction:
   UPDATE deliveries
   SET delivery_partner_id = $riderId, status = 'ASSIGNED', assigned_at = NOW()
   WHERE id = $deliveryId AND status = 'OFFERED' AND delivery_partner_id IS NULL;
   ```
   If 0 rows are updated, another rider already accepted — return `409 Conflict`.

2. **Skipping a Subscription Meal:**
   Inside a transaction, check:
   - Meal status is `SCHEDULED`.
   - Current UTC time is strictly before `meal_start_time - plan.skip_cutoff_minutes`.
   - `subscription.meals_skipped < subscription.max_skip_meals`.
   Then update meal to `SKIPPED`, increment `meals_skipped`, and optionally extend `subscription.end_date` if policy says so.

3. **Checkout & Payment:**
   - Re-read every item price and coupon rule from PostgreSQL on the server.
   - Check `idempotency_key` before creating a duplicate order.
   - Only transition order from `PENDING_PAYMENT` → `PLACED` after verified Razorpay webhook capture!

---

## 5. Implemented Prisma Schema Status (Step 2)

The initial production-ready schema has been created in [packages/db/prisma/schema.prisma](packages/db/prisma/schema.prisma) using **PostgreSQL**, **UUID** primary keys, **DECIMAL** types for money/coordinates/distances/ratings/commissions, strict **enums**, **indexes**, **unique constraints**, and **timestamps** (`created_at`, `updated_at`).

### Implemented Tables (30 Total)

| Domain | Prisma Model → PostgreSQL Table |
| :--- | :--- |
| Identity & Auth | `User` (`users`), `RefreshToken` (`refresh_tokens`), `DeviceToken` (`device_tokens`), `CustomerProfile` (`customer_profiles`), `Address` (`addresses`) |
| Partners & Discovery | `RestaurantPartner` (`restaurant_partners`), `Restaurant` (`restaurants`), `RestaurantBranch` (`restaurant_branches`), `DeliveryPartner` (`delivery_partners`) |
| Menus & Customizations | `FoodCategory` (`food_categories`), `MenuItem` (`menu_items`), `MenuCustomizationGroup` (`menu_customization_groups`), `MenuCustomizationOption` (`menu_customization_options`) |
| Cart & Coupons | `Coupon` (`coupons`), `Cart` (`carts`), `CartItem` (`cart_items`), `CouponUsage` (`coupon_usages`) |
| Orders, Payments & Delivery | `Order` (`orders`), `OrderItem` (`order_items`), `OrderEvent` (`order_events`), `Payment` (`payments`), `DeliveryAssignment` (`delivery_assignments`), `Review` (`reviews`) |
| Mess & Tiffin Subscriptions | `MessTiffinProvider` (`mess_tiffin_providers`), `MealPlan` (`meal_plans`), `SubscriptionPlan` (`subscription_plans`), `CustomerSubscription` (`customer_subscriptions`), `DailySubscriptionMenu` (`daily_subscription_menus`), `SubscriptionMealRecord` (`subscription_meal_records`) |
| Notifications | `Notification` (`notifications`) |

> **Note:** Initial migration (`prisma migrate dev`) and dev seed (`packages/db/prisma/seed.ts`) have been prepared but **not yet executed against PostgreSQL** — awaiting local command execution & verification.

---

## 6. Step 3 Database Changes — Auth, OTP Verification & Partner Documents

Updated [packages/db/prisma/schema.prisma](packages/db/prisma/schema.prisma) (now **32 tables**):
- Renamed role enum value `RESTAURANT_OWNER` → **`RESTAURANT_PARTNER`** to match the exact 4 roles (`CUSTOMER`, `RESTAURANT_PARTNER`, `DELIVERY_PARTNER`, `ADMIN`).
- Extended `users`: added `email_verified_at`, `phone_verified_at`, `failed_login_attempts`, `locked_until`.
- Extended `refresh_tokens`: added `ip_address`, `user_agent` for real session listing & revocation.
- Added **`verification_codes`** (`VerificationCode`) table: hashed 6-digit CSPRNG OTPs, `purpose` (`EMAIL_VERIFICATION`, `PHONE_VERIFICATION`, `LOGIN_OTP`, `PASSWORD_RESET`), expiry, `attempts` counter (max 5), and single-use `consumed_at`.
- Added **`partner_documents`** (`PartnerDocument`) table: shared KYC submissions for both `restaurant_partners` and `delivery_partners` (`FSSAI`, `GST`, `PAN`, `SHOP_LICENSE`, `DRIVING_LICENSE`, `GOVERNMENT_ID`, `VEHICLE_RC`, `BANK_PROOF`) with admin review status, reason, reviewer FK & timestamp.
- Added secure CLI script [packages/db/prisma/create-admin.ts](packages/db/prisma/create-admin.ts) (no public admin registration endpoint!).

---

## 7. Step 5 Database Changes — Restaurant Partner Operations & Settlements

Additive schema changes in [packages/db/prisma/schema.prisma](packages/db/prisma/schema.prisma) (now **33 tables**):
- Added `RestaurantType.HOME_KITCHEN` and `PayoutStatus` enum (`PENDING`, `PROCESSING`, `PAID`, `FAILED`).
- Extended `restaurant_partners` with payout fields (`bank_account_name`, `bank_account_number`, `bank_ifsc_code`, `bank_name`, `upi_id` — returned masked in API responses!).
- Extended `restaurants` with `minimum_order_amount`, `is_delivery_enabled`, `is_temporarily_closed`.
- Extended `mess_tiffin_providers` with `subscription_capacity` and `slot_timings`.
- Added **`payout_settlements`** (`PayoutSettlement`) table for **confirmed** settlements only (never estimated earnings!).

---

## 8. Step 6 Database Changes — Delivery Partner Dispatch, Location Logs & Payouts

Additive schema changes in [packages/db/prisma/schema.prisma](packages/db/prisma/schema.prisma) (now **35 tables**):
- Extended `delivery_partners`: `profile_photo_url`, bank/UPI payout fields (returned masked), and `location_consent_granted` (`false` by default).
- Extended `delivery_assignments`: `tip_amount`, `incentive_amount`, `pickup_otp`, `failure_reason`, `rejected_by_partner_ids`.
- Added **`rider_location_logs`** (`RiderLocationLog`) for active/online GPS pings (consent-gated).
- Added **`rider_payout_settlements`** (`RiderPayoutSettlement`) for **confirmed** rider payouts only.

---

## 9. Step 7 Database Changes — Admin Audit Logs, Settings, Support Tickets & Banners

Additive schema changes in [packages/db/prisma/schema.prisma](packages/db/prisma/schema.prisma) (now **39 tables**):
- **`admin_audit_logs`** (`AdminAuditLog`) — immutable record of every sensitive admin action.
- **`platform_settings`** (`PlatformSetting`) — configurable taxes, commissions, fees & policies.
- **`support_tickets`** (`SupportTicket`) — customer/partner/rider complaints & resolution notes.
- **`homepage_banners`** (`HomepageBanner`) — managed promotional homepage banners.

---

## 10. Step 8 Database Changes — Verification History, Media Metadata & Menu Enhancements

Additive schema changes in [packages/db/prisma/schema.prisma](packages/db/prisma/schema.prisma) (now **41 tables**):
- Added `ApprovalStatus.DOCUMENTS_REQUIRED` for full verification workflow (`PENDING` → `UNDER_REVIEW` → `DOCUMENTS_REQUIRED` → `APPROVED` / `REJECTED` / `SUSPENDED`).
- Extended `restaurants` with `cuisines String[]`.
- Extended `menu_items` with `discounted_price`, `is_bestseller`, and `is_removed_by_admin`.
- Added **`media_assets`** (`MediaAsset`) — stores **only object-storage keys/URLs & metadata** (zero raw image bytes in PostgreSQL!).
- Added **`verification_history`** (`VerificationHistory`) — immutable audit trail of every approval/rejection/docs-required/suspension decision.

---

## 11. Step 9 Database Changes — Refunds & Failed Delivery Status

Additive schema changes in [packages/db/prisma/schema.prisma](packages/db/prisma/schema.prisma) (now **42 tables**):
- Added `OrderStatus.FAILED_DELIVERY` and `RefundStatus` enum (`INITIATED`, `PROCESSED`, `FAILED`).
- Added **`refunds`** (`Refund`) table linked to `payments`.

---

## 12. Step 10 Database Changes — COD & Idempotent Razorpay Webhooks

Additive schema changes in [packages/db/prisma/schema.prisma](packages/db/prisma/schema.prisma) (now **43 tables**):
- Added `PaymentProvider.COD`.
- Added **`webhook_events`** (`WebhookEvent`) with unique `provider_event_id` for idempotent Razorpay webhook processing & error tracking.

---

## 13. Step 12 Database Changes — Subscription Pause History, Holidays & Plan Approval

Additive schema changes in [packages/db/prisma/schema.prisma](packages/db/prisma/schema.prisma) (now **45 tables**):
- Extended `subscription_plans`: `max_pause_days`, `extend_on_skip` (default `false`), `extend_on_pause` (default `true`), `approval_status` (default `PENDING`), `terms`.
- Extended `daily_subscription_menus`: `is_special`, `is_holiday_menu`.
- Added **`subscription_pause_histories`** (`SubscriptionPauseHistory`).
- Added **`provider_holidays`** (`ProviderHoliday`, unique `[provider_id, holiday_date]`).

---

## 14. Step 13 Database Changes — Notification Preferences, Referrals & Reward Ledger

Additive schema changes in [packages/db/prisma/schema.prisma](packages/db/prisma/schema.prisma) (now **50 tables**):
- Extended `coupons`: `first_order_only`, `free_delivery`, `approval_status`.
- Added **`notification_preferences`**, **`referral_codes`**, **`referrals`** (unique `referee_user_id`), **`reward_wallets`**, and **`reward_transactions`** (append-only ledger with unique `idempotency_key`).

---

## 15. Step 14 Database Changes — Ratings, Review Reports, Support Messages & Ticket History

Additive schema changes in [packages/db/prisma/schema.prisma](packages/db/prisma/schema.prisma) (now **53 tables**):
- Extended `SupportTicketStatus`: added `ASSIGNED`, `WAITING_FOR_CUSTOMER`, `ESCALATED` + `TicketPriority` enum.
- Extended `reviews`: `food_quality_rating`, `packaging_rating`, `value_rating`, `behaviour_rating`, `photo_urls`, `partner_reply`, `partner_replied_at`, `edit_count`, `moderation_reason`.
- Added **`review_reports`**, **`support_messages`** (with `is_internal_note`), and **`support_ticket_histories`**.
