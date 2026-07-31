#!/usr/bin/env bash
# update-and-restart.sh — update the production checkout and restart the
# game-server stack.
#
# Run by the deploy-webhook sidecar (apps/lorahworld-deploy-webhook) when the
# GitHub Actions "Deploy" workflow reports a new push to main, or by hand as
# the service user:
#
#   ./apps/lorahworld-deploy-webhook/scripts/update-and-restart.sh /home/lorahworld/lorahworld main
#
# Start-up and supervision stay with systemd: the stack is stopped/started
# through the lorahworld-server unit (never raw `docker compose down/up`), and
# docker compose is only invoked to build images. Since this script runs as
# the unprivileged service user, prod-setup.sh installs a sudoers drop-in
# (deploy/sudoers/lorahworld-deploy.template) allowing exactly
# `systemctl start|stop|restart lorahworld-server` — nothing else.
#
# Steps:
#   1. fetch origin/<branch> (before stopping anything, so a network failure
#      leaves the running stack untouched)
#   2. stop the game-server service via systemctl
#   3. hard-reset the checkout to origin/<branch> — tracked files only, so the
#      untracked .env and ./docker/postgres/data survive
#   4. rebuild the images from the updated checkout
#   5. start the game-server service via systemctl
#
# If any step after the stop fails, the ERR trap starts the service again from
# whatever the checkout holds at that point rather than leaving it down.
#
# The sidecar executes a temp copy of this script, so the reset in step 3 can
# safely replace this file mid-run.
set -euo pipefail

REPO_DIR="${1:?usage: update-and-restart.sh <repo-dir> [branch] [service]}"
BRANCH="${2:-main}"
SERVICE="${3:-lorahworld-server}"

log() { echo "[deploy $(date -u +%Y-%m-%dT%H:%M:%SZ)] $*"; }

cd "$REPO_DIR"

restart_on_failure() {
  log "deploy FAILED — starting $SERVICE with the current checkout"
  sudo -n systemctl start "$SERVICE" || true
}

log "fetching origin/$BRANCH"
git fetch origin "$BRANCH"

trap restart_on_failure ERR

log "stopping $SERVICE"
sudo -n systemctl stop "$SERVICE"

log "resetting checkout from $(git rev-parse --short HEAD) to origin/$BRANCH"
git reset --hard "origin/$BRANCH"

log "building production images at $(git rev-parse --short HEAD)"
docker compose --profile production build

log "starting $SERVICE"
sudo -n systemctl start "$SERVICE"

trap - ERR
log "deploy complete: $(git log -1 --format='%h %s')"
