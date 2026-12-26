# BiteRoute Admin Web Dashboard — Production Multi-Stage Dockerfile
# Build from monorepo root:
#   docker build -f apps/admin_web/Dockerfile -t biteroute-admin:latest .

FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* turbo.json ./
COPY apps/admin_web/package.json apps/admin_web/
RUN if [ -f pnpm-lock.yaml ]; then pnpm install --frozen-lockfile --filter @biteroute/admin-web...; else pnpm install --filter @biteroute/admin-web...; fi

FROM deps AS builder
ARG NEXT_PUBLIC_API_URL=https://api.biteroute.in/v1
ARG NEXT_PUBLIC_WS_URL=https://api.biteroute.in
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_WS_URL=$NEXT_PUBLIC_WS_URL
COPY apps/admin_web apps/admin_web
RUN mkdir -p apps/admin_web/public && pnpm --filter @biteroute/admin-web build

FROM node:22-alpine AS runner
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
RUN addgroup -S biteroute && adduser -S biteroute -G biteroute

COPY --from=builder /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/admin_web/package.json ./apps/admin_web/
COPY --from=builder /app/apps/admin_web/node_modules ./apps/admin_web/node_modules
COPY --from=builder /app/apps/admin_web/.next ./apps/admin_web/.next
COPY --from=builder /app/apps/admin_web/public ./apps/admin_web/public
COPY --from=builder /app/apps/admin_web/next.config.js ./apps/admin_web/

USER biteroute
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/login || exit 1

CMD ["pnpm", "--filter", "@biteroute/admin-web", "start"]
