# Multi-stage production Dockerfile for Coolify (SvelteKit 5 + adapter-node)
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies cleanly
COPY package.json package-lock.json ./
RUN npm ci

# Copy application source
COPY . .

# Public build-time environment variables (override in Coolify Build Args if needed)
ARG PUBLIC_NU_API_URL=https://api.nu-age.name.ng
ARG PUBLIC_NU_MARKETING_URL=https://nu-age.name.ng
ARG PUBLIC_NU_PORTAL_ORIGIN=https://learn.nu-age.com.ng
ARG PUBLIC_ONESIGNAL_APP_ID=36b0ae74-81fa-4bd4-bafd-09e8de69cdcc

ENV PUBLIC_NU_API_URL=$PUBLIC_NU_API_URL
ENV PUBLIC_NU_MARKETING_URL=$PUBLIC_NU_MARKETING_URL
ENV PUBLIC_NU_PORTAL_ORIGIN=$PUBLIC_NU_PORTAL_ORIGIN
ENV PUBLIC_ONESIGNAL_APP_ID=$PUBLIC_ONESIGNAL_APP_ID
ENV NODE_OPTIONS="--max-old-space-size=2048"

RUN npm run build && npm prune --omit=dev

# Production runtime image
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
ENV PROTOCOL_HEADER=x-forwarded-proto
ENV HOST_HEADER=x-forwarded-host
ENV BODY_SIZE_LIMIT=10M

COPY --from=builder /app/build ./build
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "build"]
