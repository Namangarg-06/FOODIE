# BiteRoute — Multi-City Architecture

> **Implementation:** `City` (`cities`) and `AdminRoleAssignment` (`admin_role_assignments`) models in `packages/db/prisma/schema.prisma` (now **64 tables**).

## 1. Zero Hardcoded Cities
- Each city stores its own `code`, `state`, `centerLat/Lng`, `currency`, `taxConfig`, `pricingConfig`, and `operatingRules` JSON.
- `DeliveryZone` records scope delivery fees, radii, and peak rules cleanly under each city.
- **Safety Gate:** Every newly created city defaults to **`isActive = false`** until local FSSAI, partner supply, rider supply, and unit economics are verified.

## 2. Scoped Multi-Role Admin Hierarchy
| Role | Default Scope |
| :--- | :--- |
| **`SUPER_ADMIN`** | Full platform control (`*`) |
| **`CITY_MANAGER`** | Scoped by `cityId` (approvals, city monitoring) |
| **`OPERATIONS_MANAGER`** | Live orders, alerts, dispatch, zones |
| **`RESTAURANT_SUPPORT`** | Restaurant reads, menu moderation, leads |
| **`CUSTOMER_SUPPORT`** | Tickets, order reads, refund requests |
| **`FINANCE_MANAGER`** | Payments, refund approvals, commissions, settlements |
| **`MARKETING_MANAGER`** | Campaigns, coupons, QR codes, analytics |

All assignments and city activations are logged in **`admin_audit_logs`**.
