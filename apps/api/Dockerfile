# BiteRoute Backend API — Production Multi-Stage Dockerfile
# Build from monorepo root:
#   docker build -f apps/api/Dockerfile -t biteroute-api:latest .

FROM node:20-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

# 1. Install dependencies
FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* turbo.json tsconfig.base.json ./
COPY packages/shared-types/package.json packages/shared-types/
COPY packages/db/package.json packages/db/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile || pnpm install

# 2. Build shared packages, Prisma client & NestJS API
FROM deps AS builder
COPY packages/shared-types packages/shared-types
COPY packages/db packages/db
COPY apps/api apps/api
RUN pnpm --filter @biteroute/shared-types build
RUN pnpm --filter @biteroute/db build
RUN pnpm --filter @biteroute/api build

# 3. Lean runtime image running as non-root user
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S biteroute && adduser -S biteroute -G biteroute

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared-types/dist ./packages/shared-types/dist
COPY --from=builder /app/packages/shared-types/package.json ./packages/shared-types/
COPY --from=builder /app/packages/db/dist ./packages/db/dist
COPY --from=builder /app/packages/db/prisma ./packages/db/prisma
COPY --from=builder /app/packages/db/package.json ./packages/db/
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/

USER biteroute
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/v1/health || exit 1

CMD ["node", "apps/api/dist/main.js"]
