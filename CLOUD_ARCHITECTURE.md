# BiteRoute — Cloud Architecture & Hosting Comparison (Indore-First Startup)

> **Important:** No paid cloud services, domains, or resources have been purchased or provisioned. All pricing below is approximate planning guidance (verify current pricing directly with each provider before subscribing).

---

## 1. Hosting Option Comparison (Target Region: `ap-south-1` Mumbai / Closest to Indore)

| Component | Easy Launch Option (Recommended Initial) | Growth / Scale Option | Approx. Monthly Cost (Initial MVP) |
| :--- | :--- | :--- | :--- |
| **NestJS API + Socket.IO** | **Render** or **Railway** (Singapore/India region) or **AWS App Runner / Lightsail** (Mumbai) | AWS ECS Fargate / Google Cloud Run (Mumbai) | \$7–\$25 (~\$10–\$20 typical) |
| **PostgreSQL Database** | **Supabase** (Mumbai `ap-south-1`, managed backups + pooler) or **Neon** / **AWS RDS `db.t4g.micro`** | Managed RDS Multi-AZ (Mumbai) | \$0–\$25 |
| **Admin Web (Next.js)** | **Vercel** (edge CDN, HTTPS, zero-config GitHub previews) | Vercel Pro or Docker on AWS/Cloud Run | \$0–\$20 |
| **Images & KYC Storage** | **Cloudflare R2** (0 egress fees!) or **AWS S3 (`ap-south-1`)** | Cloudflare R2 / S3 + CloudFront CDN | \$0–\$5 |
| **Redis (Cache/Queues later)** | **Upstash Redis** (pay-per-request serverless) | ElastiCache / Memorystore (Mumbai) | \$0–\$10 |
| **Push Notifications** | **Firebase Cloud Messaging (FCM)** | FCM | Free |
| **Monitoring & Errors** | **Sentry** (free tier) + **UptimeRobot** / BetterStack | Datadog / CloudWatch + Sentry | \$0–\$15 |
| **Domain & SSL** | `biteroute.in` + **Cloudflare DNS/SSL** | Cloudflare Pro | ~\$1/mo amortized |

**Estimated Initial Monthly Total (Indore-first Beta):** **~\$10 – \$65 / month** (depending on managed DB tier & traffic, excluding Razorpay transaction fees, Google Maps usage beyond free tier, and DLT SMS costs).

## 2. Recommended Initial Setup for BiteRoute (Indore-First)
1. **Database:** Managed PostgreSQL in **Mumbai (`ap-south-1`)** (Supabase or AWS RDS) for low ~15–30 ms latency to Indore, automated daily backups & SSL.
2. **Backend API:** Dockerized NestJS (`apps/api/Dockerfile`) on **Render / Railway / AWS Lightsail Mumbai** with health check `/v1/health` and readiness `/v1/health/ready`.
3. **Admin Dashboard:** **Vercel** pointing to `apps/admin_web` on `https://admin.biteroute.in`.
4. **Media & Private KYC Docs:** **Cloudflare R2** (two separate buckets: public `biteroute-media-prod` and **strictly private** `biteroute-kyc-private`!).
5. **Domain Structure:**
   - Main website (future landing page): `https://biteroute.in`
   - Backend API & WebSockets: `https://api.biteroute.in/v1`
   - Admin Console: `https://admin.biteroute.in`
   - Public media CDN: `https://media.biteroute.in`
