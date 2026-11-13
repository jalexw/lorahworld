# syntax=docker/dockerfile:1.7

# ---- builder ----
FROM oven/bun:1.4.4-alpine AS builder
WORKDIR /repo

# Copy only manifests + lockfile first so the install layer caches well.
COPY package.json bun.lock turbo.json ./
COPY apps/lorahworld-server/package.json apps/lorahworld-server/
COPY packages/lorahworld-common/package.json packages/lorahworld-common/
COPY packages/lorahworld-game-server/package.json packages/lorahworld-game-server/

# Frozen install at the monorepo root, hydrating all workspaces.
RUN bun install

# Now bring in the sources and tsconfigs for the workspaces we need.
COPY packages/lorahworld-common packages/lorahworld-common
COPY packages/lorahworld-game-server packages/lorahworld-game-server
COPY apps/lorahworld-server apps/lorahworld-server

# Turborepo runs `^build` first, so the shared packages (@lorahworld/common, then
# @lorahworld/game-server, which holds the game itself) are built before the server.
RUN bun run build --filter @lorahworld/server

# Compile the database migrations bundle (migrations/*.js + supporting sql.js).
RUN bun run --filter @lorahworld/server build:migrations

# ---- development ----
# Dev server. Brought up by docker-compose's "development" profile
# (target: development). Compose bind-mounts the source dirs over /repo for live
# edits while shadowing node_modules and @lorahworld/common's dist/ with volumes
# so the baked-in install survives. The shared packages (@lorahworld/common and
# @lorahworld/game-server) are consumed from dist/, so build them here so a bare
# `docker run` (no mounts) still boots.
FROM oven/bun:1.4.4-alpine AS development
WORKDIR /repo
ENV NODE_ENV=development \
    PORT=4269

# Manifests + lockfile first so the install layer caches well.
COPY package.json bun.lock turbo.json ./
COPY apps/lorahworld-server/package.json apps/lorahworld-server/
COPY packages/lorahworld-common/package.json packages/lorahworld-common/
COPY packages/lorahworld-game-server/package.json packages/lorahworld-game-server/

RUN bun install

# Sources for the workspaces we need.
COPY packages/lorahworld-common packages/lorahworld-common
COPY packages/lorahworld-game-server packages/lorahworld-game-server
COPY apps/lorahworld-server apps/lorahworld-server

# Build the shared packages (the filter builds @lorahworld/common first) so the
# server can import them from dist/ at startup.
RUN bun run build --filter @lorahworld/game-server

EXPOSE 4269
CMD ["bun", "run", "--filter", "@lorahworld/server", "dev"]

# ---- runtime ----
FROM oven/bun:1.4.4-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=4269

# The bun-built artifacts bundle all dependencies — no node_modules needed.
# Copy the whole dist dir so the per-world worker chunk (world.worker.js) ships
# alongside the entrypoint that spawns it.
COPY --from=builder /repo/apps/lorahworld-server/dist /app

# Ship the compiled migrations and their supporting sql module alongside the
# entrypoint so the server can run them at startup (MIGRATIONS_DIRECTORY).
COPY --from=builder /repo/apps/lorahworld-server/dist-migrations/migrations /app/migrations
COPY --from=builder /repo/apps/lorahworld-server/dist-migrations/sql.js /app/sql.js

# Drop root.
USER bun

EXPOSE 4269
CMD ["bun", "run", "/app/index.js"]
