#!/usr/bin/env bash
# update-and-restart.sh — update the production checkout and restart the
# game-server stack.
#
# Run by the deploy-webhook sidecar (apps/lorahworld-deploy-webhook) when the
# GitHub Actions "Deploy" workflow reports a new push to main, or by hand as
# the updater user:
#
#   sudo -iu lorahworld-updater \
#     /home/lorahworld/lorahworld/apps/lorahworld-deploy-webhook/scripts/update-and-restart.sh \
#     /home/lorahworld/lorahworld main
#
# Privilege separation: this script runs as the dedicated `lorahworld-updater`
# user, which holds exactly two capabilities via the sudoers drop-in installed
# by prod-setup.sh (deploy/sudoers/lorahworld-deploy.template):
#
#   * systemctl start|stop|restart of the lorahworld-server unit (as root)
#   * a fixed set of git commands against the checkout, run as the repo-owning
#     `lorahworld` user (fetch origin main, reset --hard origin/main,
#     reset --hard ORIG_HEAD, and read-only rev-parse/log)
#
# The updater is never in the docker group; image builds happen inside the
# lorahworld-server unit itself (ExecStartPre runs `docker compose build` as
# the lorahworld user, a near-no-op when the layer cache is warm). Note the
# sudoers grant pins the branch to main — deploying another branch requires
# editing the drop-in.
#
# Steps:
#   1. fetch origin/<branch> as the repo user (before stopping anything, so a
#      network failure leaves the running stack untouched)
#   2. stop the game-server service via systemctl
#   3. hard-reset the checkout to origin/<branch> — tracked files only, so the
#      untracked .env and ./docker/postgres/data survive
#   4. start the game-server service via systemctl (its unit rebuilds the
#      images from the updated checkout before bringing the stack up)
#
# If a step after the reset fails, the ERR trap rolls the checkout back to the
# pre-reset commit (git records it in ORIG_HEAD) and starts the service again,
# so a broken build never leaves the stack down on new code.
#
# The sidecar executes a temp copy of this script, so the reset in step 3 can
# safely replace this file mid-run.
set -euo pipefail

REPO_DIR="${1:?usage: update-and-restart.sh <repo-dir> [branch] [service] [repo-user]}"
BRANCH="${2:-main}"
SERVICE="${3:-lorahworld-server}"
REPO_USER="${4:-lorahworld}"

log() { echo "[deploy $(date -u +%Y-%m-%dT%H:%M:%SZ)] $*"; }

# All git operations run as the repo-owning user; -C avoids needing to cd
# into (or even read) the checkout as the updater.
repo_git() { sudo -n -u "$REPO_USER" git -C "$REPO_DIR" "$@"; }

DID_RESET=0
restore_on_failure() {
  log "deploy FAILED — restoring service"
  if [[ "$DID_RESET" -eq 1 ]]; then
    log "rolling checkout back to the pre-deploy commit (ORIG_HEAD)"
    repo_git reset --hard ORIG_HEAD || true
  fi
  sudo -n systemctl start "$SERVICE" || true
}

log "fetching origin/$BRANCH"
repo_git fetch origin "$BRANCH"

trap restore_on_failure ERR

log "stopping $SERVICE"
sudo -n systemctl stop "$SERVICE"

log "resetting checkout from $(repo_git rev-parse --short HEAD) to origin/$BRANCH"
repo_git reset --hard "origin/$BRANCH"
DID_RESET=1

log "starting $SERVICE (its unit rebuilds the images before starting the stack)"
sudo -n systemctl start "$SERVICE"

trap - ERR
log "deploy complete: $(repo_git log -1 --oneline)"
