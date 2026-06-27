# syntax=docker/dockerfile:1.7

# ---- builder ----
FROM oven/bun:1.3.14-alpine AS builder
WORKDIR /repo

# Copy only manifests + lockfile first so the install layer caches well.
COPY package.json bun.lock turbo.json ./
COPY apps/lorahworld-client/package.json apps/lorahworld-client/
COPY packages/lorahworld-common/package.json packages/lorahworld-common/

# Install at the monorepo root, hydrating all workspaces.
RUN bun install

# Now bring in the sources and tsconfigs for the two workspaces we need.
COPY packages/lorahworld-common packages/lorahworld-common
COPY apps/lorahworld-client apps/lorahworld-client

# Turborepo runs `^build` first, so @lorahworld/common (consumed from dist/) is
# built before the client. NEXT_STANDALONE_DOCKER_BUILD flips next.config.ts to
# `output: "standalone"`, emitting a self-contained server bundle.
ENV NEXT_STANDALONE_DOCKER_BUILD=true
RUN bun run build --filter @lorahworld/client

# ---- development ----
# Hot-reloading `next dev` server. Brought up by docker-compose's "development"
# profile (target: development). Compose bind-mounts the source dirs over /repo
# for HMR while shadowing node_modules, .next and @lorahworld/common's dist/ with
# volumes so the baked-in install survives. @lorahworld/common is consumed from
# dist/, so build it here so a bare `docker run` (no mounts) still boots. The dev
# script forces PORT=4268 (see apps/lorahworld-client/package.json).
FROM oven/bun:1.3.14-alpine AS development
WORKDIR /repo
ENV NODE_ENV=development \
    PORT=4268 \
    HOSTNAME=0.0.0.0

# Manifests + lockfile first so the install layer caches well.
COPY package.json bun.lock turbo.json ./
COPY apps/lorahworld-client/package.json apps/lorahworld-client/
COPY packages/lorahworld-common/package.json packages/lorahworld-common/

RUN bun install

# Sources for the two workspaces we need.
COPY packages/lorahworld-common packages/lorahworld-common
COPY apps/lorahworld-client apps/lorahworld-client

# Build the shared package so the client can import it from dist/ at startup.
RUN bun run build --filter @lorahworld/common

EXPOSE 4268
CMD ["bun", "run", "--filter", "@lorahworld/client", "dev"]

# ---- runtime ----
FROM oven/bun:1.3.14-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=4268 \
    HOSTNAME=0.0.0.0

# The standalone output mirrors the monorepo layout (Next.js infers the trace
# root from bun.lock), so the server entrypoint lives under apps/lorahworld-client.
# Static assets and the public/ dir are not included in standalone and must be
# copied alongside it.
COPY --from=builder /repo/apps/lorahworld-client/.next/standalone ./
COPY --from=builder /repo/apps/lorahworld-client/.next/static ./apps/lorahworld-client/.next/static
COPY --from=builder /repo/apps/lorahworld-client/public ./apps/lorahworld-client/public

# Drop root.
USER bun

EXPOSE 4268
CMD ["bun", "run", "/app/apps/lorahworld-client/server.js"]
