# @lorahworld/deploy-webhook

Deploy webhook sidecar for the production VM. It lets the GitHub Actions
[`Deploy` workflow](../../.github/workflows/deploy.yml) auto-update the game
server on every push to `main`: the workflow POSTs to this sidecar with a
shared secret, and the sidecar stops the production docker compose stack,
pulls the latest `main` into the repo checkout, rebuilds the images, and
starts the stack again.

```
push to main ─▶ CI (tests) ─▶ Deploy workflow ─▶ POST https://<domain>/lorahworld.deploy
                                                          │ (nginx)
                                                          ▼
                                        sidecar on 127.0.0.1:4270 ─▶ scripts/deploy.sh
                                                                       1. git fetch origin main
                                                                       2. docker compose --profile production down
                                                                       3. git reset --hard origin/main
                                                                       4. docker compose --profile production build
                                                                       5. docker compose --profile production up -d
```

The sidecar has **zero npm dependencies** — bun runs `src/index.ts` straight
from the checkout, so the VM never needs a `bun install`.

## Endpoints

| Route | Auth | Behavior |
| --- | --- | --- |
| `POST /lorahworld.deploy` | `Authorization: Bearer <secret>` | `202 {"status":"started"}`, or `{"status":"queued"}` when a deploy is already running (at most one follow-up run is queued, so a push that lands mid-deploy still gets deployed) |
| `GET /lorahworld.deploy` | `Authorization: Bearer <secret>` | Current state plus the last deploy's result and a bounded log tail |
| `GET /healthz` | none | `200 {"status":"ok"}` (loopback only; not exposed via nginx) |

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
  [`deploy/systemd/`](../../deploy/systemd)); requires bun installed for the
  service user.
- nginx only forwards the exact path `/lorahworld.deploy`
  (see [`deploy/nginx/lorahworld.conf.template`](../../deploy/nginx/lorahworld.conf.template)),
  so the secret always rides TLS.
- `git reset --hard` only touches tracked files — the VM's `.env` and the
  Postgres data directory survive deploys.
- `scripts/deploy.sh` is executed from a temp copy so the reset can safely
  replace the script itself mid-run, and if anything fails after the stack is
  stopped, an `ERR` trap restarts the stack rather than leaving it down.
- Run it by hand with `bun run apps/lorahworld-deploy-webhook/src/index.ts`,
  or trigger a manual deploy with:

  ```bash
  curl -X POST -H "Authorization: Bearer $DEPLOY_WEBHOOK_SECRET" \
    https://<domain>/lorahworld.deploy
  ```
