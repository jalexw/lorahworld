#!/usr/bin/env bash
# prod-setup.sh — install the Lorahworld production services on a VM.
#
# What it does (each step is idempotent; re-running is safe):
#   1. Creates the `lorahworld` service user (if missing) and adds it to the
#      `docker` group so it can run the app + db via docker compose.
#   2. Renders deploy/systemd/lorahworld-server.service.template, installs it
#      as /etc/systemd/system/lorahworld-server.service and enables it.
#   3. Renders the nginx reverse-proxy config for --domain. If no Let's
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
#   --repo-dir <path>  Repo checkout the systemd unit runs from
#                      (default: the directory containing this script)
#   --skip-systemd     Do not install/enable the systemd unit
#   --skip-nginx       Do not install the nginx config (implies --skip-certbot)
#   --skip-certbot     Do not run certbot (installs the HTTP bootstrap config
#                      if no certificate exists yet)
#   -h, --help         Show this help
#
# See the "Production deployment" section of the README for the full runbook.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

RUN_USER="lorahworld"
REPO_DIR="$SCRIPT_DIR"
DOMAIN=""
CERTBOT_EMAIL=""
SKIP_SYSTEMD=0
SKIP_NGINX=0
SKIP_CERTBOT=0

SERVICE_NAME="lorahworld-server"
NGINX_SITE_NAME="lorahworld"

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
    --repo-dir)    REPO_DIR="$(cd "${2:?--repo-dir needs a value}" && pwd)"; shift 2 ;;
    --skip-systemd) SKIP_SYSTEMD=1; shift ;;
    --skip-nginx)  SKIP_NGINX=1; shift ;;
    --skip-certbot) SKIP_CERTBOT=1; shift ;;
    -h|--help)     usage; exit 0 ;;
    *)             usage >&2; die "unknown argument: $1" ;;
  esac
done

[[ $EUID -eq 0 ]] || die "must run as root (sudo ./prod-setup.sh ...)"
[[ -f "$REPO_DIR/docker-compose.yml" ]] \
  || die "no docker-compose.yml in '$REPO_DIR' — pass the repo checkout via --repo-dir"
[[ $SKIP_NGINX -eq 1 || -n "$DOMAIN" ]] \
  || die "--domain is required unless --skip-nginx is given"

command -v docker >/dev/null 2>&1 \
  || die "docker is not installed (https://docs.docker.com/engine/install/)"
docker compose version >/dev/null 2>&1 \
  || die "the docker compose plugin is not installed (docker-compose-plugin package)"

# Substitute the template placeholders. Values land inside sed replacement
# strings, so reject the delimiter rather than corrupting the output.
for v in "$RUN_USER" "$REPO_DIR" "$DOMAIN"; do
  [[ "$v" != *"|"* ]] || die "'|' is not supported in user/path/domain values"
done
render() {
  sed -e "s|__RUN_USER__|$RUN_USER|g" \
      -e "s|__REPO_DIR__|$REPO_DIR|g" \
      -e "s|__DOMAIN__|$DOMAIN|g" \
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

# --- 2. systemd unit ---------------------------------------------------------

if [[ $SKIP_SYSTEMD -eq 1 ]]; then
  log "skipping systemd unit (--skip-systemd)"
else
  unit_src="$REPO_DIR/deploy/systemd/lorahworld-server.service.template"
  unit_dst="/etc/systemd/system/${SERVICE_NAME}.service"
  [[ -f "$unit_src" ]] || die "missing template: $unit_src"

  log "installing $unit_dst (user=$RUN_USER, repo=$REPO_DIR)"
  render "$unit_src" > "$unit_dst"
  systemctl daemon-reload
  systemctl enable "$SERVICE_NAME"
  log "enabled ${SERVICE_NAME}.service (start it with: systemctl start $SERVICE_NAME)"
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
log "  6. curl -fsS https://${DOMAIN:-<your-domain>}/lorahworld.api-server-id"
