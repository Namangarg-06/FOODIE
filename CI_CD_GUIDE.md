# BiteRoute — CI/CD Guide (GitHub Actions)

## 1. Automated CI ([.github/workflows/ci.yml](.github/workflows/ci.yml))
Triggers automatically on every **Pull Request** and push to `main` / `staging`:
1. **Backend & Admin job:** Installs pnpm workspace → builds `@biteroute/shared-types` & `@biteroute/db` → runs NestJS unit tests → builds NestJS API → typechecks & builds Next.js Admin Dashboard.
2. **Flutter matrix job:** Runs `flutter pub get`, `flutter analyze`, and `flutter test` across `customer_app`, `restaurant_app`, and `delivery_app`.

> Broken builds fail CI immediately and block merging via GitHub branch protection rules.

## 2. Production Release Gate ([.github/workflows/deploy-production.yml](.github/workflows/deploy-production.yml))
- **Manual trigger only** (`workflow_dispatch`).
- Requires typing **`DEPLOY-PRODUCTION`**.
- Protected by **GitHub Environment (`production`) required reviewer approval**.
- Builds production Docker images cleanly (`apps/api/Dockerfile`, `apps/admin_web/Dockerfile`).
