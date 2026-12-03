# lorahworld

## Description

The 3D magic fantasy RPG

## Game Client

[https://lorahworld.jalexw.ca](https://lorahworld.jalexw.ca)

## Playing offline

The client is a PWA: once a visitor has loaded it, a service worker keeps
the game on their device, and **Play Offline** on the title screen
(`/play-offline`) runs it single-player with no connection — the game server
itself (`packages/lorahworld-game-server`, the same code the dedicated
server runs) is started inside the page. Nothing is saved between offline
sessions, and no account or game server is involved. It needs nothing from
an operator beyond serving the client over HTTPS (service workers require
it).

## Desktop app

The client also ships as a desktop app for Windows, macOS and Linux (an
AppImage, which is also what a Steam Deck takes):
[`apps/lorahworld-desktop`](./apps/lorahworld-desktop), an Electron shell
around a **static export** of the client. It is the same
game, played against the same game servers with the same account — or
offline, single-player, with no account at all (**Play Offline**, as on the
site) — fullscreen, in a window of its own, with keyboard and mouse or a
gamepad.

```bash
# 1. The client as plain files (no Next server): apps/lorahworld-client/out
cd apps/lorahworld-client
SCHEMAVAULTS_CLIENT_APP_ID="lorahworld-client" \
DEFAULT_GAME_SERVER_URL="https://lorahworld-game-server.jalexw.ca" \
  bun run build:static

# 2. The app
cd ../lorahworld-desktop
bun run launch          # run it from source (F11 toggles fullscreen)
bun run package         # this platform's installers, in release/
bun run smoke --packaged  # check that the packaged app starts
```

The static build works on a pruned copy of the source: the wiki, the
standalone character editor and the files only a website needs (service
worker, web app manifest, search engine files) are left out — the list is
`apps/lorahworld-client/src/lib/static-export/static-export-plan.ts`, and
`LORAHWORLD_STATIC_EXPORT_KEEP` can bring a page back (e.g. `src/app/docs`,
for the wiki in the app). Offline play is always part of it.

The **Desktop app** workflow (`.github/workflows/desktop.yml`) does all of
this in CI for the three platforms, signs the packages (when the signing
credentials below are set), smoke-tests each packaged app, and keeps the
packages as workflow artifacts.

**Releases.** The app's version is the client's — `version` in
`apps/lorahworld-client/package.json`, the version every client presents to
game servers. When main has a client version that has no GitHub Release yet,
the workflow publishes one once all three platforms have packaged: tag
`v<version>`, with the installers and the update metadata attached. So to
release, bump the client's version in a pull request and merge it; merges
that leave the version alone publish nothing. (Running the workflow by hand
on main does the same.)

**Downloads and updates.** Players download the app from the site's
**`/downloads`** page, which lists the latest release's packages (asked of
GitHub's API, cached ten minutes; the desktop app's own build leaves the page
out). Installed apps keep themselves up to date from the same releases: they
look shortly after starting and every four hours, download a new version in
the background, and install it when the player quits — or at once, if they
choose to restart when asked (never in the middle of play). That covers the
Windows installer, the Linux AppImage and a *signed* macOS app; the portable
Windows `.zip` and an unsigned macOS app only say a new version is out, and
the Linux `.tar.gz` does not look. A game server's refusal of an outdated app
offers **Update**, which restarts into the downloaded update.

Both need the releases to be **public** — players download without a GitHub
account, and the API the page asks answers only for public repositories. No
bucket or CDN is involved: GitHub serves the files. Either make this
repository public, or keep it private and publish to a public repository
that holds only the releases: set the `LORAHWORLD_DESKTOP_RELEASES_REPOSITORY`
repository variable (`owner/repo`) and a `LORAHWORLD_DESKTOP_RELEASES_TOKEN`
secret that can write to it, and the same variable on the site's deployment.
While the releases stay private, `/downloads` says there is nothing to
download and installed apps find no updates.

**Signing.** Each platform is signed when its credentials are set as
repository secrets / variables, and built unsigned (with a warning) otherwise;
set the variable `LORAHWORLD_DESKTOP_REQUIRE_SIGNING=true` to fail instead
once signing is set up.

| Platform | What it takes | Secrets / variables |
| --- | --- | --- |
| macOS | A Developer ID Application certificate (Apple Developer Program), and notarization. macOS only installs updates over a signed app. Without them the app is signed ad hoc — never left unsigned, which macOS reports as "damaged" — and players allow it once (System Settings → Privacy & Security → Open Anyway); it then only says when a new version is out. | `MACOS_CERTIFICATE` (the `.p12`, base64), `MACOS_CERTIFICATE_PASSWORD`; notarizing with an App Store Connect API key: `APPLE_API_KEY` (the `.p8`'s text), `APPLE_API_KEY_ID`, `APPLE_API_ISSUER` — or with an Apple ID: `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` |
| Windows | Azure Trusted Signing (or a code signing certificate file). Without it SmartScreen warns on every new version. | Variables `AZURE_TRUSTED_SIGNING_ENDPOINT`, `AZURE_TRUSTED_SIGNING_ACCOUNT`, `AZURE_TRUSTED_SIGNING_CERTIFICATE_PROFILE`, `AZURE_TRUSTED_SIGNING_PUBLISHER_NAME`; secrets `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` — or secrets `WINDOWS_CERTIFICATE` (base64) and `WINDOWS_CERTIFICATE_PASSWORD` |
| Linux | Nothing: the AppImage and the `.tar.gz` are not signed; the updater checks each download's SHA-512 against the release's metadata. | — |

Once a signed Windows version is installed, its updater accepts only
installers signed by the same publisher, so keep the publisher name stable.

Two things to know as an operator:

- **The app's pages are served under the client's own origin** (`SITE_URL`,
  default `https://lorahworld.jalexw.ca`) from the files it ships — the site
  itself is never contacted. That is what lets players sign in with the
  callback URL already registered for the client app
  (`<SITE_URL>/auth/authorize`); a build for another deployment sets
  `SITE_URL` (and `SCHEMAVAULTS_CLIENT_APP_ID`, `DEFAULT_GAME_SERVER_URL`)
  when building the export.
- **These settings are baked in at build time.** A static export has no
  server to read an environment at request time, so the default game server
  and the auth settings are those of the build (repository variables of the
  same names override the workflow's defaults).

Electron apps do not run on games consoles (PlayStation, Xbox, Switch):
those need a port built with the platform holder's SDK. See the
`desktop-app` skill (`.claude/skills/desktop-app/SKILL.md`) for how the app
is put together and what such a port could reuse.

## Production deployment

The game server runs in production as a docker compose stack (Postgres + the
authoritative game server) on a single VM, supervised by systemd and fronted
by an nginx reverse proxy that terminates TLS with Let's Encrypt (certbot)
credentials:

```
players ──HTTPS/WSS──▶ nginx (:443, certbot TLS) ──▶ 127.0.0.1:4269 game server ──▶ postgres
                                                     └── docker compose --profile production ──┘
```

Both containers publish their ports on `127.0.0.1` only, so nginx is the sole
public entrypoint. The stack runs as a dedicated `lorahworld` user, and the
deployment templates live in [`deploy/`](./deploy):

| File | Purpose |
| --- | --- |
| `deploy/systemd/lorahworld-server.service.template` | systemd unit that runs the compose stack as the `lorahworld` user |
| `deploy/systemd/lorahworld-deploy-webhook.service.template` | systemd unit for the deploy webhook sidecar (auto-deploys on push to main) |
| `deploy/sudoers/lorahworld-deploy.template` | sudoers drop-in granting the `lorahworld-updater` user scoped `systemctl` commands on the game-server unit plus pinned `git` commands run as `lorahworld` |
| `deploy/nginx/lorahworld.conf.template` | nginx reverse proxy with TLS from certbot credentials |
| `deploy/nginx/lorahworld-http.conf.template` | HTTP-only bootstrap config used to obtain the first certificate |
| `prod-setup.sh` | installs all of the above (user, docker group, systemd, nginx, certbot) |
| `.env.example` | template for the production `.env` read by docker-compose.yml |

### Prerequisites

On a fresh VM (instructions assume Debian/Ubuntu):

```bash
# Docker Engine + the compose plugin: https://docs.docker.com/engine/install/
# nginx + certbot (with the nginx authenticator plugin):
sudo apt update
sudo apt install -y nginx certbot python3-certbot-nginx git
```

Point a DNS A/AAAA record for your domain (e.g. `game.example.com`) at the
VM's public IP, and open ports 80 and 443 in whatever firewall fronts the VM.
Port 4269 should **not** be opened — game traffic enters through nginx.

### 1. Create the service accounts

Two dedicated accounts run the stack rather than root:

- **`lorahworld`** owns the repo checkout and runs the app + db containers,
  so it joins the `docker` group;
- **`lorahworld-updater`** runs the deploy webhook sidecar (see "Automatic
  deploys" below). It joins the `lorahworld` group so it can read the
  checkout, and is deliberately **not** in the `docker` group — its only
  privileges are scoped sudo grants for `systemctl` on the game-server unit
  and a fixed set of `git` commands run as `lorahworld`.

```bash
sudo useradd --create-home --shell /bin/bash lorahworld
sudo usermod -aG docker lorahworld
sudo useradd --create-home --shell /bin/bash lorahworld-updater
sudo usermod -aG lorahworld lorahworld-updater
```

> **Note:** membership in the `docker` group is root-equivalent on the host
> (any member can start privileged containers), which is exactly why the game
> runs as a dedicated account — use `lorahworld` for nothing but this stack,
> and keep the updater account out of the group entirely.
> Group membership takes effect on next login (`sudo -iu lorahworld` starts a
> fresh login shell, so it picks the group up immediately).

`prod-setup.sh` performs all of these steps automatically if the users are
missing.

### 2. Clone the repo and configure `.env`

The monorepo's canonical location on the VM is
**`/home/lorahworld/lorahworld`** — the repo checkout in the service user's
home directory. `prod-setup.sh`, the systemd/sudoers templates, and the
deploy webhook all default to this path (everything accepts an override, but
the commands below assume it). Cloning as the service user also means it owns
the checkout, including the Postgres data directory created inside it at
`./docker/postgres/data`:

```bash
sudo -iu lorahworld
git clone https://github.com/jalexw/lorahworld.git /home/lorahworld/lorahworld
cd /home/lorahworld/lorahworld
cp .env.example .env
chmod 600 .env
vim .env
```

> **Note — pulling over SSH with a read-only deploy key:** the HTTPS URL
> above is fine for cloning a public repo, but if the repo is private — or
> you just don't want credentials on the VM — give the checkout its own
> repo-scoped **read-only deploy key** and fetch over SSH instead. The key
> must belong to the `lorahworld` user, since the deploy webhook runs
> `git fetch origin main` as that user (see "Automatic deploys" below). As
> `lorahworld`, generate a dedicated keypair and point `~/.ssh/config` at it:
>
> ```bash
> ssh-keygen -t ed25519 -N "" -f ~/.ssh/lorahworld-deploy -C "lorahworld-deploy"
> cat >> ~/.ssh/config <<'EOF'
> Host github.com
>   User git
>   IdentityFile ~/.ssh/lorahworld-deploy
>   IdentitiesOnly yes
> EOF
> chmod 600 ~/.ssh/config
> ```
>
> Then add the contents of `~/.ssh/lorahworld-deploy.pub` on GitHub under the
> repository's **Settings → Deploy keys → Add deploy key**, leaving "Allow
> write access" **unchecked** — the VM only ever pulls. Finally, use the SSH
> remote instead of the HTTPS URL above:
>
> ```bash
> git clone git@github.com:jalexw/lorahworld.git /home/lorahworld/lorahworld
> ```
>
> or switch an existing checkout with
> `git remote set-url origin git@github.com:jalexw/lorahworld.git` (verify
> with `git fetch origin main`).

docker-compose.yml reads `.env` automatically. At minimum, set real values
for:

- `POSTGRES_SUPERUSER_PASSWORD` / `POSTGRES_PASSWORD` — database credentials
  (applied on the first boot, while `./docker/postgres/data` is still empty)
- `SCHEMAVAULTS_API_SERVER_ID` / `SCHEMAVAULTS_AUTH_JWKS_ACCESS_PRIVATE_KEY` —
  this server's registered SchemaVaults API server id and the JWKS access
  private key used to fetch the keyset that validates player access tokens

Optionally, set `GAME_SERVER_PASSWORD` to gate the server behind a shared
password (see [Game server password](#game-server-password) below), and
`SCHEMAVAULTS_RESOURCE_URL` to publish OAuth protected resource metadata (see
[OAuth protected resource metadata](#oauth-protected-resource-metadata)
below).

Everything else has sensible production defaults (see the comments in
[.env.example](./.env.example)).

### 3. Build the images and smoke-test the stack

Still as the `lorahworld` user:

```bash
cd /home/lorahworld/lorahworld
docker compose --profile production build
docker compose --profile production up -d
docker compose --profile production logs -f   # watch it boot; Ctrl-C to detach
curl -fsS http://127.0.0.1:4269/lorahworld.api-server-id
# → {"api_server_id":"..."}
docker compose --profile production down
```

### 4. Run `prod-setup.sh`

Back as a sudoer, install the systemd unit and the nginx site (and obtain the
Let's Encrypt certificate) in one shot:

```bash
sudo /home/lorahworld/lorahworld/prod-setup.sh \
  --domain game.example.com \
  --email you@example.com
```

The script is idempotent (safe to re-run) and:

1. creates the `lorahworld` and `lorahworld-updater` users with their group
   memberships (`docker` for the former, `lorahworld` for the latter), if
   needed;
2. renders + installs `/etc/systemd/system/lorahworld-server.service` and
   enables it, along with the sudoers drop-in for deploys and (if bun is
   installed for the updater user) the `lorahworld-deploy-webhook` unit —
   see "Automatic deploys" below;
3. if no certificate exists yet, installs the HTTP-only bootstrap nginx
   config, obtains one via `certbot certonly --nginx`, then installs the TLS
   reverse-proxy config pointing at the certbot credentials in
   `/etc/letsencrypt/live/<domain>/`.

Use `--skip-nginx`, `--skip-certbot`, or `--skip-systemd` to opt out of
individual steps, `--user`/`--repo-dir` to override the defaults (the repo
checkout is assumed to be at `/home/lorahworld/lorahworld`), and
`--help` for details. Certbot's packaged systemd timer renews the certificate
automatically; the `--deploy-hook` passed by the script reloads nginx when it
does.

Then start the service:

```bash
sudo systemctl start lorahworld-server
curl -fsS https://game.example.com/lorahworld.api-server-id
```

Finally, point the game client deployment's `DEFAULT_GAME_SERVER_URL` at
`https://game.example.com` (the client fetches `/lorahworld.api-server-id` for
auth discovery and speaks Socket.IO over `/lorahworld.socket/`; nginx proxies
both, including the WebSocket upgrade). A client deployed anywhere but
`https://lorahworld.jalexw.ca` should also set `SITE_URL` to its own origin, so
its generated `/robots.txt` and `/sitemap.xml` give the right absolute URLs.

### Game server password

`GAME_SERVER_PASSWORD` turns the deployment into a private server: players must
type the password into the **Game Server Password** field on the client's
`/connect` screen, and the client sends it in the Socket.IO handshake. The
server compares it with a constant-time (timing-safe) comparison and refuses
the connection when it does not match — before the player's access token is
even looked at, and regardless of which auth mode the server runs in. It is an
extra gate in front of player authentication, not a replacement for it.

Leaving it blank or unset (the default) means no password is required. The
value is read only by the game server process; it is never included in the
public server config announced to clients.

```bash
# .env, next to docker-compose.yml
GAME_SERVER_PASSWORD="$(openssl rand -base64 24)"
```

`docker-compose.yml` passes it through to the `lorahworld-server-production`
service, so applying a change is just:

```bash
sudo systemctl restart lorahworld-server
```

### Accepted client versions

Every client presents its version in the Socket.IO handshake — the client's
app version, `apps/lorahworld-client/package.json`, which is also the
desktop app's release version — and the server refuses clients older than
the oldest one its code still works with. The desktop app installs a new
release only when its player quits, and a browser tab (or the installed web
app's cached build) can be behind a deploy, so an outdated client is told to
update rather than left to fail part-way into a game.

**By default** the server accepts the versions from the minimum built into
its code on (`MINIMUM_CLIENT_VERSION` in
`apps/lorahworld-server/src/utils/client-version-config.ts`). Developers
raise it in the same change as anything older clients cannot follow — new
content, changed socket events, changed physics; the `client-versions` skill
(`.claude/skills/client-versions/SKILL.md`) has the rules. A deploy of such
a change refuses the older clients from then on, with no operator action.

**`ACCEPTED_CLIENT_VERSIONS`** replaces that default on one deployment, with
any semver range — for instance to keep accepting the previous version for a
while after a deploy, or to demand a newer one than the code does:

```bash
# .env, next to docker-compose.yml
ACCEPTED_CLIENT_VERSIONS=">=0.0.39"
```

It replaces the code's minimum entirely, so remove it once it is no longer
needed — otherwise later raises of the minimum never take effect. Blank or
unset means the built-in default. The server refuses to boot on a value that
is not a semver range.

A refused player is told which versions the server accepts and which they
have, with a button to fix it: **Update** in the desktop app (a restart into
the update it has downloaded, or the site's `/downloads` page), **Reload** in
a browser. The check runs first, before the password
and the access token. Clients from before versions were sent (0.0.38 and
older) present none and are always refused. Each socket's version is logged.

New characters start in a short tutorial: the **Tutorial Vale**, one shared
world (id `tutorial`, reserved) the server creates at boot: a village in a
deep valley. It walks a newcomer through walking into the village, jumping
up onto the smithy's terrace, picking up gear at its armoury and fighting
training dummies in its yard, and ends in a rift out to the default world
at the valley's end. Stepping through the
rift finishes the tutorial **for good**: there is no way back into it (no
admin `/world`, portal or later join sends anyone there), and the character
arrives with a **fresh start** — everything they carried or learned in the
tutorial (its gear, any skill experience) stays behind.

`TUTORIAL_WORLD` switches it:

```bash
# .env, next to docker-compose.yml
TUTORIAL_WORLD="enabled"   # the default: new characters start in the tutorial
TUTORIAL_WORLD="disabled"  # new characters go straight to the default world
```

Only characters new to the server are sent into it. Characters that already
existed when the tutorial was added, and characters created while it is
disabled, count as having skipped it, so switching it on later never pulls
anyone already out in the world back in. A character who left the tutorial
partway returns to where they were; one who was partway through when the
tutorial was disabled is moved to the default world with a fresh start.
Deleting the tutorial world from the Worlds page regenerates it (while the
tutorial is enabled), like the default world. Apply a change with
`sudo systemctl restart lorahworld-server`.

### Admins (granting a user admin rights by uid)

Admins are the players allowed to run privileged commands — the in-game
chat's `/time` command and the lobby sidebar's admin-only "Worlds" page. Who they are
lives in the `admins` database table: one row per user uid (the player's
SchemaVaults auth uuid — in local insecure dev mode, whatever Player UID
they connect with on `/connect`), and a user is an admin exactly when their
uid has a row. Admins show up with a red "Admin" badge in the lobby's
"Players online" list.

There are two ways to add a uid to the list:

1. **Bootstrap via `ADMIN_UIDS`** — set the env var to the uuid(s), comma
   or whitespace separated, and restart the server:

   ```bash
   # .env, next to docker-compose.yml
   ADMIN_UIDS="6f1c1f9a-0000-0000-0000-000000000000"
   ```

   ```bash
   sudo systemctl restart lorahworld-server
   ```

   On boot every listed uid is inserted into the `admins` table (uids
   already present are left untouched). This is how a fresh deployment
   bootstraps its first admin. The table stays the source of truth
   afterwards: removing a uid from `ADMIN_UIDS` does **not** revoke an
   already granted admin.

2. **Insert directly into the `admins` table** — works while the server is
   running and takes effect immediately, no restart needed (admin checks
   query the database per privileged command; nothing is cached). As the
   `lorahworld` user on the VM:

   ```bash
   cd /home/lorahworld/lorahworld
   docker compose --profile production exec postgres \
     psql -U lorahworld -d lorahworld \
     -c "INSERT INTO admins (uid, note) VALUES ('<user-uuid>', 'why they were granted') ON CONFLICT (uid) DO NOTHING;"
   ```

   `-U` / `-d` are the `POSTGRES_USER` / `POSTGRES_DATABASE` values from
   `.env` (both default to `lorahworld`), and `note` is optional free-text
   bookkeeping — `ADMIN_UIDS`-seeded rows get a note saying so.

To revoke an admin, delete the row; that too takes effect on their next
privileged command:

```bash
docker compose --profile production exec postgres \
  psql -U lorahworld -d lorahworld \
  -c "DELETE FROM admins WHERE uid = '<user-uuid>';"
```

The same applies in local development against the dev stack's database
(`docker compose --profile db up -d`): either set `ADMIN_UIDS` in
`apps/lorahworld-server/.env` before starting `bun run dev`, or insert into
the local `admins` table with the same SQL.

### Deleting a world (and regenerating the default world)

Admins can delete a world from the "Worlds" page in the lobby sidebar's
Admin group (`/game/worlds`): each row has a delete button behind a confirmation dialog.
Deleting a world permanently removes its stored terrain and blocks, and any
players currently in it are kicked out of it — to the lobby, or straight
into a replacement world when there is one (see below).

Deleting the server's **default** world (the `WORLD_ID` env var, default
`lorahworld`) does not leave the server without a world: it is immediately
re-created from scratch with a fresh clock and the currently **configured**
default terrain generator, and the players who were in it are moved straight
into the regenerated world (they ride a loading screen into the fresh
terrain rather than being dropped at the lobby). That is the supported way
to move a long-lived server off a legacy world: a server whose default world
was generated with `hills_v1` keeps that generator forever (the generator is
stored per world), so deleting the default world from "Manage Worlds"
regenerates it with the current default generator (`biome_v2`, smooth
rolling ground with seas and lakes; worlds generated with the older,
terraced `biome_v1` keep it until regenerated this way).

It is also how an existing world gets the **spawn town** and its villages:
a biome world's spawn stands in a town (and villages lie in the wilds), but
generated chunks keep what they were generated with, so a world explored
before towns existed keeps its old spawn — its villagers never appear where
their village was not built. Regenerate it to start players in the town.

### Healthcheck endpoints

Each layer of the production stack answers its own unauthenticated
healthcheck, so the client's `/connect` page (and you, with `curl`) can tell
which layer is down (paths are defined in
`packages/lorahworld-common/src/GameServerHttpRoutes.ts`):

| Route | Answered by | Meaning when it responds `{"status":"ok"}` |
| --- | --- | --- |
| `/lorahworld.healthz` | game server app | Server finished booting and is accepting connections (a `503 {"status":"shutting_down"}` once a graceful shutdown has begun) |
| `/lorahworld.updater-healthz` | deploy webhook sidecar (via nginx) | Sidecar up; body includes `deploy.state` (`"running"` = update in progress) |
| `/lorahworld.nginx-healthz` | nginx itself, no upstream | VM + nginx up, even while the apps are down |

On the proxied healthcheck routes nginx rewrites a dead upstream's `502` into
a CORS-readable `503 {"status":"unreachable"}`, so a browser can distinguish
"that layer is down" from "the whole VM is unreachable" (a cross-origin
response without CORS headers looks like a network failure). The `/connect`
form probes all three and reports: online, updating (deploy running — back
shortly), game server down (VM reachable), or server unreachable (VM down or
wrong URL).

### OAuth protected resource metadata

The game server answers `/.well-known/oauth-protected-resource` (RFC 9728,
served by `@schemavaults/auth-server-sdk/oauth-protected-resource`) so OAuth
clients that know only the server's URL can discover which SchemaVaults auth
server issues its access tokens and which `resource` URL to request them for.
It publishes nothing (404) until `SCHEMAVAULTS_RESOURCE_URL` is set to the
server's public URL:

```bash
# .env
SCHEMAVAULTS_RESOURCE_URL="https://game.example.com"
```

```bash
curl -fsS https://game.example.com/.well-known/oauth-protected-resource
# → {"resource":"https://game.example.com","authorization_servers":["https://..."],
#    "bearer_methods_supported":["header"],"resource_name":"Lorahworld game server"}
```

The URL must be `https` in production and staging, without a query or
fragment; an unusable value stops the server from booting. Tokens a client
requests for it carry the URL as their audience instead of the API server id,
and the server accepts both. On the auth server, register the URL's origin as
one of the game server's API server domains, or token requests for it fail
with `invalid_target`. The document is public (`Access-Control-Allow-Origin:
*`) and cached for an hour; nginx's catch-all proxy forwards it to the game
server.

### Automatic deploys (webhook sidecar)

Pushes to `main` can auto-deploy to the VM: after the CI workflow passes, the
[`Deploy` workflow](./.github/workflows/deploy.yml) POSTs (with a shared
secret) to the deploy webhook sidecar
([`apps/lorahworld-deploy-webhook`](./apps/lorahworld-deploy-webhook)), which
stops the `lorahworld-server` systemd service, hard-resets the checkout to
`origin/main`, and starts the service again (the unit rebuilds the images
from the checkout on start). The sidecar runs as the dedicated
`lorahworld-updater` user: a sudoers drop-in (installed by `prod-setup.sh`)
grants it exactly `systemctl start/stop/restart lorahworld-server` plus a
pinned set of `git` commands run as `lorahworld` — start-up and supervision
stay with systemd, and the updater never gets docker access. nginx forwards
only the exact path `https://<domain>/lorahworld.update` to the sidecar on
`127.0.0.1:4270`.

To enable it:

1. Install bun for the updater user (the sidecar runs from the checkout with
   zero dependencies, so no `bun install` is needed):

   ```bash
   sudo -iu lorahworld-updater bash -c 'curl -fsSL https://bun.sh/install | bash'
   ```

2. Generate a secret and set `DEPLOY_WEBHOOK_SECRET` in
   `/home/lorahworld/lorahworld/.env`:

   ```bash
   openssl rand -hex 32
   ```

3. Re-run `prod-setup.sh` (it renders + enables
   `lorahworld-deploy-webhook.service` and the nginx location; use
   `--skip-webhook` to opt out), then:

   ```bash
   sudo systemctl start lorahworld-deploy-webhook
   ```

4. On GitHub, add the repository Actions secrets `DEPLOY_WEBHOOK_URL`
   (`https://<your-domain>/lorahworld.update`) and `DEPLOY_WEBHOOK_SECRET`
   (the value from step 2).

The next push to `main` deploys itself once CI is green (the workflow can
also be run manually via `workflow_dispatch`). Deploy progress lands in
`journalctl -u lorahworld-deploy-webhook`, and an authenticated
`GET /lorahworld.update` returns the last deploy's status and log tail. See
the [sidecar README](./apps/lorahworld-deploy-webhook/README.md) for details.

### Installing the services manually

`prod-setup.sh` is only a template renderer + installer; each template's
header comment documents the equivalent manual `sed | tee` commands if you
prefer to install (or customize) the systemd unit and nginx site by hand.

### Operations

```bash
# Service lifecycle (the unit runs `docker compose --profile production up -d`)
sudo systemctl status|start|stop|restart lorahworld-server

# Logs
docker compose --profile production logs -f            # as lorahworld, in /home/lorahworld/lorahworld
journalctl -u lorahworld-server                         # compose up/down output

# Deploy an update by hand (pushes to main deploy automatically via the
# webhook sidecar — see "Automatic deploys" above)
sudo -iu lorahworld-updater
/home/lorahworld/lorahworld/apps/lorahworld-deploy-webhook/scripts/update-and-restart.sh /home/lorahworld/lorahworld main
exit
```

- **Performance.** Every world's game loop is profiled all the time. A tick
  that overruns its 25 ms budget logs a `Can't keep up!` warning naming what
  it spent its time on (at most one every 10 s per world), and an admin can
  type `/perf` in game for the latest report (ticks per second against the
  target, tick time percentiles, dropped movement inputs, the heaviest
  ticks broken down). Set `PERF_LOG_REPORTS=true` in `.env` to log every
  report window (`PERF_REPORT_INTERVAL_SECONDS`, default 10) as well. To
  reproduce a walk through a large world offline:
  `cd packages/lorahworld-game-server && bun run perf:walk -- --explored=30`.
- **Restarts save everyone.** On SIGTERM (`systemctl stop|restart`, every
  deploy's `docker compose down`) or SIGINT the server shuts down gracefully:
  the healthcheck turns `503` and new sockets are refused, every connected
  player is told in chat that the server is shutting down, each running
  world stops and saves the players still in it, and the database writes are
  flushed before the process exits. `SHUTDOWN_TIMEOUT_SECONDS` (default 20)
  caps how long that may take — the compose service's `stop_grace_period`
  (30 s) must stay above it, or Docker kills the server mid-save; a second
  signal exits at once. Between restarts every world also **autosaves** the
  players whose state changed every `AUTOSAVE_INTERVAL_SECONDS` (default
  60; `0` turns it off), so a crash or an OOM kill loses at most that much.
  The log shows `Shutdown complete.` after a clean stop.
- **Database data** persists on the host in
  `/home/lorahworld/lorahworld/docker/postgres/data` (bind mount) — include
  it in VM backups. The app role/database are only
  provisioned on first boot while that directory is empty.
- **Direct exposure without nginx** (e.g. a staging box): set
  `LORAHWORLD_SERVER_BIND_HOST=0.0.0.0` in `.env` and open port 4269. The same
  applies to Postgres via `POSTGRES_BIND_HOST`, though exposing it publicly is
  not recommended.

## Development

See [CLAUDE.md](./CLAUDE.md) for the development setup (local dev without the
auth server, commands, and architecture notes), or run `./dev.sh` for the
dockerized development stack.

## Attributions

Made with love for Laura ❤️
