# BiteRoute — Environment Setup Guide (Dev / Staging / Production)

| Environment | Template / Location | Database | Razorpay Mode | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Development** | `.env` (copied from `.env.example`) | Local Docker PostgreSQL | `rzp_test_...` | Day-to-day coding & testing |
| **Staging** | Cloud Secret Manager (`staging`) | Separate Staging PostgreSQL | `rzp_test_...` | Pre-release QA & 2-device testing |
| **Production** | Cloud Secret Manager (`production`) | Managed Production PostgreSQL (Mumbai) | `rzp_live_...` *(after KYC & approval)* | Real users & live transactions |

### Secret Management Rules
1. **Never** commit `.env`, `.env.production`, `google-services.json`, `GoogleService-Info.plist`, Firebase service-account JSON, or Android `.jks` keystores.
2. Use **completely different** `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values per environment (minimum 64 random hex chars).
3. Restrict Google Maps keys by IP (backend), package + SHA-1 (Android), Bundle ID (iOS), and HTTP referrer (Admin Web).
4. Rotate any secret immediately if suspected leaked.
