# BiteRoute Public Website & SEO Portal — Production Multi-Stage Dockerfile
# Build from monorepo root:
#   docker build -f apps/web/Dockerfile -t biteroute-web:latest .

FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* turbo.json ./
COPY apps/web/package.json apps/web/
RUN if [ -f pnpm-lock.yaml ]; then pnpm install --frozen-lockfile --filter @biteroute/web...; else pnpm install --filter @biteroute/web...; fi

FROM deps AS builder
ARG NEXT_PUBLIC_SITE_URL=https://biteroute.in
ARG NEXT_PUBLIC_API_URL=https://api.biteroute.in/v1
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
COPY apps/web apps/web
RUN mkdir -p apps/web/public && pnpm --filter @biteroute/web build

FROM node:22-alpine AS runner
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001
ENV HOSTNAME=0.0.0.0
RUN addgroup -S biteroute && adduser -S biteroute -G biteroute

COPY --from=builder /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/web/package.json ./apps/web/
COPY --from=builder /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=builder /app/apps/web/.next ./apps/web/.next
COPY --from=builder /app/apps/web/public ./apps/web/public
COPY --from=builder /app/apps/web/next.config.ts ./apps/web/

USER biteroute
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3001/ || exit 1

CMD ["pnpm", "--filter", "@biteroute/web", "start"]
