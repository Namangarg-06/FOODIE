# BiteRoute Backend API — Production Multi-Stage Dockerfile
# Build from monorepo root:
#   docker build -f apps/api/Dockerfile -t biteroute-api:latest .

FROM node:22-alpine AS base
RUN apk add --no-cache openssl
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

# 1. Install workspace dependencies (API + shared-types + db)
FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* turbo.json tsconfig.base.json ./
COPY packages/shared-types/package.json packages/shared-types/
COPY packages/db/package.json packages/db/
COPY apps/api/package.json apps/api/
# Use --no-frozen-lockfile only until pnpm-lock.yaml is generated on Node 22 LTS and committed.
RUN if [ -f pnpm-lock.yaml ]; then pnpm install --frozen-lockfile --filter @biteroute/api...; else pnpm install --filter @biteroute/api...; fi

# 2. Build shared packages, Prisma client & NestJS API
FROM deps AS builder
COPY packages/shared-types packages/shared-types
COPY packages/db packages/db
COPY apps/api apps/api
RUN pnpm --filter @biteroute/shared-types build
RUN pnpm --filter @biteroute/db build
RUN pnpm --filter @biteroute/api build
RUN mkdir -p packages/shared-types/node_modules packages/db/node_modules apps/api/node_modules

# 3. Lean runtime image running as non-root user
FROM node:22-alpine AS runner
RUN apk add --no-cache openssl
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S biteroute && adduser -S biteroute -G biteroute

# Copy root & per-workspace node_modules so pnpm symlinks resolve cleanly at runtime
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared-types/node_modules ./packages/shared-types/node_modules
COPY --from=builder /app/packages/shared-types/dist ./packages/shared-types/dist
COPY --from=builder /app/packages/shared-types/package.json ./packages/shared-types/
COPY --from=builder /app/packages/db/node_modules ./packages/db/node_modules
COPY --from=builder /app/packages/db/dist ./packages/db/dist
COPY --from=builder /app/packages/db/prisma ./packages/db/prisma
COPY --from=builder /app/packages/db/package.json ./packages/db/
COPY --from=builder /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/

USER biteroute
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/v1/health || exit 1

CMD ["node", "apps/api/dist/main.js"]
