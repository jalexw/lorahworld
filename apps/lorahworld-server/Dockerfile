# syntax=docker/dockerfile:1.7

# ---- builder ----
FROM oven/bun:1.3.11-alpine AS builder
WORKDIR /repo

# Copy only manifests + lockfile first so the install layer caches well.
COPY package.json bun.lock turbo.json ./
COPY apps/lorahworld-server/package.json apps/lorahworld-server/
COPY packages/lorahworld-common/package.json packages/lorahworld-common/

# Frozen install at the monorepo root, hydrating all workspaces.
RUN bun install \
    --filter "./packages/*" \
    --filter "./apps/lorahworld-server" \
    --filter "@lorahworld/monorepo"

# Now bring in the sources and tsconfigs for the two workspaces we need.
COPY packages/lorahworld-common packages/lorahworld-common
COPY apps/lorahworld-server apps/lorahworld-server

# Turborepo runs `^build` first, so @lorahworld/common is built before the server.
RUN bun run build --filter @lorahworld/server

# ---- runtime ----
FROM oven/bun:1.3.11-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=4269

# The bun-built artifact bundles all dependencies — no node_modules needed.
COPY --from=builder /repo/apps/lorahworld-server/dist/index.js /app/index.js

# Drop root.
USER bun

EXPOSE 4269
CMD ["bun", "run", "/app/index.js"]
