#!/usr/bin/env bash
# prod-setup.sh — install the Lorahworld production services on a VM.
#
# What it does (each step is idempotent; re-running is safe):
#   1. Creates the `lorahworld` service user (if missing) and adds it to the
#      `docker` group so it can run the app + db via docker compose. Also
#      creates the `lorahworld-updater` user that runs the deploy webhook
#      sidecar — in the `lorahworld` group so it can read the checkout, but
#      never in `docker` (docker-group membership is root-equivalent).
#   2. Renders deploy/systemd/lorahworld-server.service.template, installs it
#      as /etc/systemd/system/lorahworld-server.service and enables it, and
#      installs a sudoers drop-in (deploy/sudoers/lorahworld-deploy.template)
#      granting the updater user exactly: systemctl start/stop/restart of that
#      unit, and a fixed set of git commands run as the `lorahworld` user.
#   3. Renders deploy/systemd/lorahworld-deploy-webhook.service.template and
#      installs/enables the deploy webhook sidecar (running as the updater
#      user), so GitHub Actions can auto-deploy pushes to main (skipped with
#      a warning if bun is not installed for the updater user).
#   4. Renders the nginx reverse-proxy config for --domain. If no Let's
#      Encrypt certificate exists yet it installs the HTTP-only bootstrap
#      config, obtains one with `certbot certonly --nginx`, then installs the
#      TLS config referencing the certbot credentials.
#
# Usage:
#   sudo ./prod-setup.sh --domain game.example.com --email you@example.com
#
# Options:
#   --domain <host>    Public hostname nginx serves (required unless --skip-nginx)
#   --email <email>    Email registered with Let's Encrypt (enables fully
#                      non-interactive certbot; omit to answer prompts)
#   --user <name>      Service account to run docker compose (default: lorahworld)
#   --updater-user <name>  Account that runs the deploy webhook sidecar
#                      (default: lorahworld-updater)
#   --repo-dir <path>  Repo checkout the systemd unit runs from
#                      (default: /home/<user>/lorahworld — the canonical
#                      checkout in the service user's home directory)
#   --skip-systemd     Do not install/enable the systemd units
#   --skip-webhook     Do not install/enable the deploy webhook sidecar unit
#   --skip-nginx       Do not install the nginx config (implies --skip-certbot)
#   --skip-certbot     Do not run certbot (installs the HTTP bootstrap config
#                      if no certificate exists yet)
#   -h, --help         Show this help
#
# See the "Production deployment" section of the README for the full runbook.
set -euo pipefail

RUN_USER="lorahworld"
UPDATER_USER="lorahworld-updater"
# Default repo checkout: /home/<user>/lorahworld, computed after arg parsing
# so --user is taken into account. --repo-dir overrides.
REPO_DIR=""
DOMAIN=""
CERTBOT_EMAIL=""
SKIP_SYSTEMD=0
SKIP_WEBHOOK=0
SKIP_NGINX=0
SKIP_CERTBOT=0

SERVICE_NAME="lorahworld-server"
WEBHOOK_SERVICE_NAME="lorahworld-deploy-webhook"
NGINX_SITE_NAME="lorahworld"

# Absolute path to the bun binary running the deploy webhook sidecar;
# detected in the systemd step and substituted for __BUN_BIN__.
BUN_BIN=""

# Absolute paths to systemctl and git for the sudoers drop-in; detected in
# the systemd step and substituted for __SYSTEMCTL_BIN__ / __GIT_BIN__.
SYSTEMCTL_BIN=""
GIT_BIN=""

log()  { echo "[prod-setup] $*"; }
warn() { echo "[prod-setup] WARNING: $*" >&2; }
die()  { echo "[prod-setup] ERROR: $*" >&2; exit 1; }

usage() {
  # Print the header comment block (everything between the shebang and the
  # first non-comment line) with the leading "# " stripped.
  sed -n '2,/^set -euo pipefail$/p' "${BASH_SOURCE[0]}" | sed '$d' | sed 's/^# \{0,1\}//'
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --domain)      DOMAIN="${2:?--domain needs a value}"; shift 2 ;;
    --email)       CERTBOT_EMAIL="${2:?--email needs a value}"; shift 2 ;;
    --user)        RUN_USER="${2:?--user needs a value}"; shift 2 ;;
    --updater-user) UPDATER_USER="${2:?--updater-user needs a value}"; shift 2 ;;
    --repo-dir)    REPO_DIR="$(cd "${2:?--repo-dir needs a value}" && pwd)"; shift 2 ;;
    --skip-systemd) SKIP_SYSTEMD=1; shift ;;
    --skip-webhook) SKIP_WEBHOOK=1; shift ;;
    --skip-nginx)  SKIP_NGINX=1; shift ;;
    --skip-certbot) SKIP_CERTBOT=1; shift ;;
    -h|--help)     usage; exit 0 ;;
    *)             usage >&2; die "unknown argument: $1" ;;
  esac
done

[[ -n "$REPO_DIR" ]] || REPO_DIR="/home/${RUN_USER}/lorahworld"

[[ $EUID -eq 0 ]] || die "must run as root (sudo ./prod-setup.sh ...)"
[[ -f "$REPO_DIR/docker-compose.yml" ]] \
  || die "no docker-compose.yml in '$REPO_DIR' — clone the repo there or pass --repo-dir"
[[ $SKIP_NGINX -eq 1 || -n "$DOMAIN" ]] \
  || die "--domain is required unless --skip-nginx is given"

command -v docker >/dev/null 2>&1 \
  || die "docker is not installed (https://docs.docker.com/engine/install/)"
docker compose version >/dev/null 2>&1 \
  || die "the docker compose plugin is not installed (docker-compose-plugin package)"

# Substitute the template placeholders. Values land inside sed replacement
# strings, so reject the delimiter rather than corrupting the output.
for v in "$RUN_USER" "$UPDATER_USER" "$REPO_DIR" "$DOMAIN"; do
  [[ "$v" != *"|"* ]] || die "'|' is not supported in user/path/domain values"
done
render() {
  sed -e "s|__RUN_USER__|$RUN_USER|g" \
      -e "s|__UPDATER_USER__|$UPDATER_USER|g" \
      -e "s|__REPO_DIR__|$REPO_DIR|g" \
      -e "s|__DOMAIN__|$DOMAIN|g" \
      -e "s|__BUN_BIN__|$BUN_BIN|g" \
      -e "s|__SYSTEMCTL_BIN__|$SYSTEMCTL_BIN|g" \
      -e "s|__GIT_BIN__|$GIT_BIN|g" \
      "$1"
}

# --- 1. Service user + docker group -----------------------------------------

if id -u "$RUN_USER" >/dev/null 2>&1; then
  log "user '$RUN_USER' already exists"
else
  log "creating user '$RUN_USER'"
  useradd --create-home --shell /bin/bash "$RUN_USER"
fi

# Membership in the docker group lets the service user manage the app + db
# containers. Note this is root-equivalent access on the host — the account
# should be used for nothing but running this stack.
getent group docker >/dev/null || groupadd docker
if id -nG "$RUN_USER" | tr ' ' '\n' | grep -qx docker; then
  log "user '$RUN_USER' is already in the docker group"
else
  log "adding user '$RUN_USER' to the docker group"
  usermod -aG docker "$RUN_USER"
fi

if ! su -s /bin/sh -c "test -r '$REPO_DIR/docker-compose.yml'" "$RUN_USER"; then
  warn "'$RUN_USER' cannot read $REPO_DIR/docker-compose.yml —"
  warn "fix ownership (e.g. chown -R $RUN_USER: $REPO_DIR) before starting the service"
fi
if [[ ! -f "$REPO_DIR/.env" ]]; then
  warn "$REPO_DIR/.env not found — copy .env.example to .env and fill in real"
  warn "secrets before starting the service"
fi

# Updater account: runs the deploy webhook sidecar. It reads the checkout via
# the run user's group and holds only the scoped sudo grants installed below —
# never docker-group membership (which is root-equivalent).
if id -u "$UPDATER_USER" >/dev/null 2>&1; then
  log "user '$UPDATER_USER' already exists"
else
  log "creating user '$UPDATER_USER'"
  useradd --create-home --shell /bin/bash "$UPDATER_USER"
fi

getent group "$RUN_USER" >/dev/null \
  || die "group '$RUN_USER' does not exist — cannot grant '$UPDATER_USER' read access to the checkout"
if id -nG "$UPDATER_USER" | tr ' ' '\n' | grep -qx "$RUN_USER"; then
  log "user '$UPDATER_USER' is already in the '$RUN_USER' group"
else
  log "adding user '$UPDATER_USER' to the '$RUN_USER' group (read access to the checkout)"
  usermod -aG "$RUN_USER" "$UPDATER_USER"
fi

if ! su -s /bin/sh -c "test -r '$REPO_DIR/docker-compose.yml'" "$UPDATER_USER"; then
  warn "'$UPDATER_USER' cannot read $REPO_DIR/docker-compose.yml — grant the"
  warn "'$RUN_USER' group read/traverse access (e.g. chmod g+rX /home/$RUN_USER)"
  warn "so the deploy webhook sidecar can run from the checkout"
fi

# --- 2. systemd unit ---------------------------------------------------------

if [[ $SKIP_SYSTEMD -eq 1 ]]; then
  log "skipping systemd units (--skip-systemd)"
else
  unit_src="$REPO_DIR/deploy/systemd/lorahworld-server.service.template"
  unit_dst="/etc/systemd/system/${SERVICE_NAME}.service"
  [[ -f "$unit_src" ]] || die "missing template: $unit_src"

  log "installing $unit_dst (user=$RUN_USER, repo=$REPO_DIR)"
  render "$unit_src" > "$unit_dst"
  systemctl daemon-reload
  systemctl enable "$SERVICE_NAME"
  log "enabled ${SERVICE_NAME}.service (start it with: systemctl start $SERVICE_NAME)"

  # Sudoers drop-in: deploys run as the updater user but stop/start the stack
  # through the systemd unit above and update the checkout as the run user,
  # so grant exactly those systemctl and git commands.
  SYSTEMCTL_BIN="$(command -v systemctl)"
  GIT_BIN="$(command -v git)" || die "git is not installed"
  [[ "$SYSTEMCTL_BIN" != *"|"* && "$GIT_BIN" != *"|"* ]] \
    || die "'|' is not supported in the systemctl/git paths"
  sudoers_src="$REPO_DIR/deploy/sudoers/lorahworld-deploy.template"
  sudoers_dst="/etc/sudoers.d/lorahworld-deploy"
  [[ -f "$sudoers_src" ]] || die "missing template: $sudoers_src"

  sudoers_tmp="$(mktemp)"
  render "$sudoers_src" > "$sudoers_tmp"
  if visudo -cf "$sudoers_tmp" >/dev/null; then
    install -m 0440 -o root -g root "$sudoers_tmp" "$sudoers_dst"
    log "installed $sudoers_dst ($UPDATER_USER may systemctl start/stop/restart"
    log "$SERVICE_NAME and run scoped git commands as $RUN_USER)"
  else
    rm -f "$sudoers_tmp"
    die "rendered sudoers file failed visudo validation — not installing it"
  fi
  rm -f "$sudoers_tmp"

  # Deploy webhook sidecar: runs directly from the checkout via bun, so bun
  # must be installed for the updater user (or system-wide).
  if [[ $SKIP_WEBHOOK -eq 1 ]]; then
    log "skipping deploy webhook unit (--skip-webhook)"
  else
    updater_home="$(getent passwd "$UPDATER_USER" | cut -d: -f6)"
    if [[ -n "$updater_home" && -x "$updater_home/.bun/bin/bun" ]]; then
      BUN_BIN="$updater_home/.bun/bin/bun"
    elif command -v bun >/dev/null 2>&1; then
      BUN_BIN="$(command -v bun)"
    fi

    if [[ -z "$BUN_BIN" ]]; then
      warn "bun not found for '$UPDATER_USER' — skipping the deploy webhook unit."
      warn "install it as the updater user:"
      warn "  sudo -iu $UPDATER_USER bash -c 'curl -fsSL https://bun.sh/install | bash'"
      warn "then re-run this script to enable webhook auto-deploys"
    else
      [[ "$BUN_BIN" != *"|"* ]] || die "'|' is not supported in the bun path"
      webhook_src="$REPO_DIR/deploy/systemd/${WEBHOOK_SERVICE_NAME}.service.template"
      webhook_dst="/etc/systemd/system/${WEBHOOK_SERVICE_NAME}.service"
      [[ -f "$webhook_src" ]] || die "missing template: $webhook_src"

      log "installing $webhook_dst (user=$UPDATER_USER, bun=$BUN_BIN)"
      render "$webhook_src" > "$webhook_dst"
      systemctl daemon-reload
      systemctl enable "$WEBHOOK_SERVICE_NAME"
      log "enabled ${WEBHOOK_SERVICE_NAME}.service (start it with: systemctl start $WEBHOOK_SERVICE_NAME)"

      if ! grep -qE '^DEPLOY_WEBHOOK_SECRET=.*[A-Za-z0-9]' "$REPO_DIR/.env" 2>/dev/null; then
        warn "DEPLOY_WEBHOOK_SECRET is not set in $REPO_DIR/.env — the webhook"
        warn "sidecar will refuse to start until it is (openssl rand -hex 32)"
      fi
    fi
  fi
fi

# --- 3. nginx + certbot -------------------------------------------------------

install_nginx_conf() {
  # Render $1 into the nginx config dir, handling both the Debian/Ubuntu
  # sites-available layout and the RHEL-style conf.d layout.
  local template="$1"
  if [[ -d /etc/nginx/sites-available ]]; then
    render "$template" > "/etc/nginx/sites-available/${NGINX_SITE_NAME}.conf"
    ln -sf "/etc/nginx/sites-available/${NGINX_SITE_NAME}.conf" \
           "/etc/nginx/sites-enabled/${NGINX_SITE_NAME}.conf"
  elif [[ -d /etc/nginx/conf.d ]]; then
    render "$template" > "/etc/nginx/conf.d/${NGINX_SITE_NAME}.conf"
  else
    die "cannot find /etc/nginx/sites-available or /etc/nginx/conf.d — is nginx installed?"
  fi
}

reload_nginx() {
  nginx -t
  systemctl reload nginx 2>/dev/null || systemctl restart nginx
}

if [[ $SKIP_NGINX -eq 1 ]]; then
  log "skipping nginx config (--skip-nginx)"
else
  command -v nginx >/dev/null 2>&1 || die "nginx is not installed (apt install nginx)"
  tls_template="$REPO_DIR/deploy/nginx/lorahworld.conf.template"
  http_template="$REPO_DIR/deploy/nginx/lorahworld-http.conf.template"
  [[ -f "$tls_template" && -f "$http_template" ]] \
    || die "missing nginx templates under $REPO_DIR/deploy/nginx"

  systemctl enable --now nginx >/dev/null 2>&1 || true
  cert_dir="/etc/letsencrypt/live/$DOMAIN"

  if [[ ! -f "$cert_dir/fullchain.pem" && $SKIP_CERTBOT -eq 0 ]]; then
    command -v certbot >/dev/null 2>&1 \
      || die "certbot is not installed (apt install certbot python3-certbot-nginx), or pass --skip-certbot"

    # No certificate yet: serve HTTP-only so certbot's nginx authenticator has
    # a matching server block to answer the ACME challenge from.
    log "no certificate for $DOMAIN yet — installing bootstrap HTTP config"
    install_nginx_conf "$http_template"
    reload_nginx

    log "requesting Let's Encrypt certificate for $DOMAIN"
    certbot_args=(certonly --nginx -d "$DOMAIN" --deploy-hook "systemctl reload nginx")
    if [[ -n "$CERTBOT_EMAIL" ]]; then
      certbot_args+=(-m "$CERTBOT_EMAIL" --agree-tos --no-eff-email --non-interactive)
    fi
    certbot "${certbot_args[@]}"
  fi

  if [[ -f "$cert_dir/fullchain.pem" ]]; then
    log "installing TLS reverse-proxy config for $DOMAIN"
    install_nginx_conf "$tls_template"
    reload_nginx
    log "nginx is proxying https://$DOMAIN -> 127.0.0.1:4269"
  else
    log "no certificate at $cert_dir — installing bootstrap HTTP config only"
    install_nginx_conf "$http_template"
    reload_nginx
    warn "obtain a certificate (certbot certonly --nginx -d $DOMAIN) and re-run"
    warn "this script to switch nginx to the TLS config"
  fi
fi

# --- Done ---------------------------------------------------------------------

log "setup complete. Next steps:"
log "  1. sudo -iu $RUN_USER               # work as the service user"
log "  2. cd $REPO_DIR && cp -n .env.example .env && \${EDITOR:-nano} .env"
log "  3. docker compose --profile production build"
log "  4. exit                             # back to the sudoer"
log "  5. sudo systemctl start $SERVICE_NAME"
log "  6. sudo systemctl start $WEBHOOK_SERVICE_NAME   # webhook auto-deploys"
log "  7. curl -fsS https://${DOMAIN:-<your-domain>}/lorahworld.api-server-id"
