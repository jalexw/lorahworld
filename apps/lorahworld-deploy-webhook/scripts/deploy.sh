#!/usr/bin/env bash
# deploy.sh — update the production checkout and restart the game-server stack.
#
# Run by the deploy-webhook sidecar (apps/lorahworld-deploy-webhook) when the
# GitHub Actions "Deploy" workflow reports a new push to main, or by hand as
# the service user:
#
#   ./apps/lorahworld-deploy-webhook/scripts/deploy.sh ~/lorahworld main
#
# Steps:
#   1. fetch origin/<branch> (before stopping anything, so a network failure
#      leaves the running stack untouched)
#   2. stop the production compose stack
#   3. hard-reset the checkout to origin/<branch> — tracked files only, so the
#      untracked .env and ./docker/postgres/data survive
#   4. rebuild the images from the updated checkout
#   5. start the stack again
#
# If any step after the stop fails, the ERR trap restarts the stack from
# whatever the checkout holds at that point rather than leaving it down.
#
# The sidecar executes a temp copy of this script, so the reset in step 3 can
# safely replace this file mid-run.
set -euo pipefail

REPO_DIR="${1:?usage: deploy.sh <repo-dir> [branch]}"
BRANCH="${2:-main}"

log() { echo "[deploy $(date -u +%Y-%m-%dT%H:%M:%SZ)] $*"; }

cd "$REPO_DIR"

restart_on_failure() {
  log "deploy FAILED — restarting the stack with the current checkout"
  docker compose --profile production up -d --remove-orphans || true
}

log "fetching origin/$BRANCH"
git fetch origin "$BRANCH"

trap restart_on_failure ERR

log "stopping production stack"
docker compose --profile production down

log "resetting checkout from $(git rev-parse --short HEAD) to origin/$BRANCH"
git reset --hard "origin/$BRANCH"

log "building production images at $(git rev-parse --short HEAD)"
docker compose --profile production build

log "starting production stack"
docker compose --profile production up -d --remove-orphans

trap - ERR
log "deploy complete: $(git log -1 --format='%h %s')"
