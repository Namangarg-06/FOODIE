# BiteRoute — Pragmatic Scalability & Performance Plan

> **Architecture Principle:** Stay a **Modular Monolith** (NestJS + PostgreSQL + Redis + Object Storage). **Do NOT split into microservices** unless measurable traffic bottlenecks demand it!

| Scale Tier | Approx Orders / Day | Practical Upgrades Needed |
| :--- | :--- | :--- |
| **Tier 1 — Indore Pilot** | `< 500` | Single NestJS container + managed Postgres + Redis + S3/R2 + CDN |
| **Tier 2 — Full Indore** | `500 – 5,000` | PgBouncer pooling, Redis caching for menus/zones, BullMQ background jobs (alerts, daily tiffin gen, cron cleanups), image WebP resizing |
| **Tier 3 — Multi-City MP** | `5,000 – 25,000` | Horizontal NestJS replicas (stateless + Socket.IO Redis adapter), Postgres Read Replica for BI/analytics queries, Pg trigram/Typesense search |
| **Tier 4 — National Scale** | `25,000+` | Dedicated analytics warehouse, partitioned location logs, selective service extraction only for proven hot paths (e.g., live tracking ingestion) |

Keep monitoring simple: uptime alerts, p95 API latency, DB CPU/connections, webhook failures, and error tracking before adding infrastructure bills.
