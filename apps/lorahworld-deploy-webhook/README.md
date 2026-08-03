# @lorahworld/deploy-webhook

Deploy webhook sidecar for the production VM. It lets the GitHub Actions
[`Deploy` workflow](../../.github/workflows/deploy.yml) auto-update the game
server on every push to `main`: the workflow POSTs to this sidecar with a
shared secret, and the sidecar stops the `lorahworld-server` systemd service,
pulls the latest `main` into the repo checkout (as the repo-owning
`lorahworld` user), and starts the service again — the server unit rebuilds
the images from the checkout on start. Start-up and supervision stay with
systemd.

The sidecar runs as the dedicated, unprivileged **`lorahworld-updater`**
user, a separate account from `lorahworld` (which owns the checkout and the
docker stack):

```
push to main ─▶ CI (tests) ─▶ Deploy workflow ─▶ POST https://<domain>/lorahworld.update
                                                          │ (nginx)
                                                          ▼
                                 sidecar on 127.0.0.1:4270 (user: lorahworld-updater)
                                                          │
                                                          ▼ scripts/update-and-restart.sh
                                       1. sudo -u lorahworld git fetch origin main
                                       2. sudo systemctl stop lorahworld-server
                                       3. sudo -u lorahworld git reset --hard origin/main
                                       4. sudo systemctl start lorahworld-server
                                          (the unit's ExecStartPre rebuilds the images)
```

The sidecar has **zero npm dependencies** — bun runs `src/index.ts` straight
from the checkout, so the VM never needs a `bun install`.

## Endpoints

| Route | Auth | Behavior |
| --- | --- | --- |
| `POST /lorahworld.update` | `Authorization: Bearer <secret>` | `202 {"status":"started"}`, or `{"status":"queued"}` when a deploy is already running (at most one follow-up run is queued, so a push that lands mid-deploy still gets deployed) |
| `GET /lorahworld.update` | `Authorization: Bearer <secret>` | Current state plus the last deploy's result and a bounded log tail |
| `GET /healthz` | none | `200 {"status":"ok","deploy":{"state":"idle"\|"running","queued":bool}}` (loopback only; not exposed via nginx) |
| `GET /lorahworld.updater-healthz` | none | Same body as `/healthz`, with CORS headers; nginx proxies exactly this path so the game client's `/connect` page can tell an in-progress deploy (`state:"running"`, game server intentionally down) apart from an outage. No log tails — those stay behind the authenticated `GET /lorahworld.update`. |

Secrets are compared in constant time; anything else is `404`/`405`.

## Configuration

Environment variables (in production: the repo-root `.env`, loaded by the
systemd unit's `EnvironmentFile`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `DEPLOY_WEBHOOK_SECRET` | — (required, ≥16 chars) | Shared secret; generate with `openssl rand -hex 32` |
| `DEPLOY_WEBHOOK_HOST` | `127.0.0.1` | Bind interface (keep loopback behind nginx) |
| `DEPLOY_WEBHOOK_PORT` | `4270` | Listen port |
| `DEPLOY_WEBHOOK_REPO_DIR` | repo containing this app | Checkout the deploy updates |
| `DEPLOY_WEBHOOK_BRANCH` | `main` | Branch deployed from |
| `DEPLOY_WEBHOOK_TIMEOUT_SECONDS` | `1800` | Kill a deploy run exceeding this |
| `DEPLOY_WEBHOOK_EXIT_AFTER_DEPLOY` | `true` | Exit 0 after a successful deploy so systemd restarts the sidecar on the updated sidecar code |

## Deployment notes

- Installed on the VM by [`prod-setup.sh`](../../prod-setup.sh) as the
  `lorahworld-deploy-webhook` systemd service (template in
  [`deploy/systemd/`](../../deploy/systemd)), running as `lorahworld-updater`;
  requires bun installed for that user.
- The updater is in the `lorahworld` group (read access to the checkout) and
  never in `docker`. Its only privileges come from the sudoers drop-in
  ([`deploy/sudoers/lorahworld-deploy.template`](../../deploy/sudoers/lorahworld-deploy.template)):
  `systemctl start|stop|restart lorahworld-server` as root, and a pinned set
  of git commands run as `lorahworld` (`fetch origin main`,
  `reset --hard origin/main`, `reset --hard ORIG_HEAD`, plus read-only
  `rev-parse`/`log`). Image builds happen inside the game-server unit
  (`ExecStartPre`), so the updater needs no docker access — and the git
  grant is pinned to `main`, so deploying another branch means editing the
  drop-in.
- nginx only forwards the exact path `/lorahworld.update`
  (see [`deploy/nginx/lorahworld.conf.template`](../../deploy/nginx/lorahworld.conf.template)),
  so the secret always rides TLS.
- `git reset --hard` only touches tracked files — the VM's `.env` and the
  Postgres data directory survive deploys.
- `scripts/update-and-restart.sh` is executed from a temp copy so the reset
  can safely replace the script itself mid-run. If a step fails after the
  reset, an `ERR` trap rolls the checkout back to the pre-deploy commit
  (`ORIG_HEAD`) and starts the service again, so a broken build restarts the
  old version instead of leaving the stack down.
- Run it by hand with `bun run apps/lorahworld-deploy-webhook/src/index.ts`,
  or trigger a manual deploy with:

  ```bash
  curl -X POST -H "Authorization: Bearer $DEPLOY_WEBHOOK_SECRET" \
    https://<domain>/lorahworld.update
  ```
