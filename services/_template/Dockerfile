# syntax=docker/dockerfile:1.7

# ---- Stage 1: deps (install pnpm + workspace deps with caching) ----
FROM node:22.22.2-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate

# Copy workspace manifests only (cached layer as long as deps unchanged)
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/tsconfig/package.json ./packages/tsconfig/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/service-kit/package.json ./packages/service-kit/
COPY services/_template/package.json ./services/_template/
RUN pnpm install --frozen-lockfile --filter "@faro/_template..."

# ---- Stage 2: build ----
FROM deps AS build
COPY packages ./packages
COPY services/_template ./services/_template
RUN pnpm --filter "@faro/shared-types" build \
 && pnpm --filter "@faro/service-kit" build \
 && pnpm --filter "@faro/_template" build

# ---- Stage 3: runtime ----
FROM node:22.22.2-alpine AS runtime
WORKDIR /app
RUN apk add --no-cache tini && addgroup -S faro && adduser -S faro -G faro

# Runtime needs only compiled JS + production node_modules
ENV NODE_ENV=production
COPY --from=build --chown=faro:faro /app/node_modules ./node_modules
COPY --from=build --chown=faro:faro /app/packages ./packages
COPY --from=build --chown=faro:faro /app/services/_template/dist ./services/_template/dist
COPY --from=build --chown=faro:faro /app/services/_template/package.json ./services/_template/

USER faro
WORKDIR /app/services/_template
EXPOSE 3000
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/main.js"]
