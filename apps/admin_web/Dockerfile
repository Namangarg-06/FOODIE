# BiteRoute Admin Web Dashboard — Production Multi-Stage Dockerfile
# Build from monorepo root:
#   docker build -f apps/admin_web/Dockerfile -t biteroute-admin:latest .

FROM node:20-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* turbo.json ./
COPY apps/admin_web/package.json apps/admin_web/
RUN pnpm install --filter @biteroute/admin-web...

FROM deps AS builder
ARG NEXT_PUBLIC_API_URL=https://api.biteroute.in/v1
ARG NEXT_PUBLIC_WS_URL=https://api.biteroute.in
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_WS_URL=$NEXT_PUBLIC_WS_URL
COPY apps/admin_web apps/admin_web
RUN pnpm --filter @biteroute/admin-web build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S biteroute && adduser -S biteroute -G biteroute
COPY --from=builder /app ./
USER biteroute
EXPOSE 3000
CMD ["npm", "--prefix", "apps/admin_web", "run", "start"]
