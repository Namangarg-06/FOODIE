# BiteRoute

An original, full-stack food delivery and meal subscription startup platform built as a scalable monorepo.

> **New here?** Start with [PROJECT_PLAN.md](PROJECT_PLAN.md), then check [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md) for your next step.

## The Four Connected Applications + Shared Backend

| App / Service | Folder | Technology |
| :--- | :--- | :--- |
| **Customer Mobile App** | `apps/customer_app` | Flutter & Dart |
| **Restaurant / Business Partner App** | `apps/restaurant_app` | Flutter & Dart |
| **Delivery Partner Mobile App** | `apps/delivery_app` | Flutter & Dart |
| **Admin Web Dashboard** | `apps/admin_web` | Next.js (TypeScript) |
| **Backend API & Realtime Server** | `apps/api` | Node.js + NestJS (TypeScript) |
| **Database Layer** | `packages/db` | PostgreSQL + PostGIS + Prisma ORM |
| **Shared Flutter Core** | `packages/flutter_core` | Dart package (theme, API client, models) |
| **Shared TS Types** | `packages/shared-types` | TypeScript enums & contracts |

## Core Integrations
- **Notifications:** Firebase Cloud Messaging (FCM)
- **Maps & Live Tracking:** Google Maps Platform + Socket.IO WebSockets
- **Payments:** Razorpay (Test Mode first, production later)
- **Version Control:** Git & GitHub

## Project Documentation
- [PROJECT_PLAN.md](PROJECT_PLAN.md) — Goals, scope, features, tech stack & working rules
- [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) — How all 4 apps talk to the same NestJS backend, diagrams & security
- [DATABASE_DESIGN.md](DATABASE_DESIGN.md) — Complete PostgreSQL + Prisma ER diagram & table specifications (including Mess/Tiffin subscriptions)
- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) — REST endpoints, WebSocket events & FCM payload spec
- [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) — Milestone-by-milestone plan with tests & approval gates
- [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md) — Live tracker, environment check & decisions log
- [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md) — Beginner-friendly software installation guide

## Current Status
**Milestone 1 (Project Foundation & Documentation)** — Ready for review and approval.
No application code has been written yet.
