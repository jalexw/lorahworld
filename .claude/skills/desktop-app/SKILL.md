---
name: desktop-app
description: Lorahworld as a desktop app — the client's static export (`bun run build:static`: a pruned copy of the source built with `output: "export"`, the plan of what is pruned, `renderAtRequestTime()` in place of `connection()`, `isRouteInBuild()` for links to pages a build may not have, the export's manifest) and the Electron shell around it (`apps/lorahworld-desktop`: the pages served under the site's own HTTPS origin by a protocol handler, the auth session routes answered by the main process with the refresh token in the session's cookie store, the sign-in window and the navigation policy, the content security policy, permissions and fuses, fullscreen and the remembered window state, the Quit button), auto-updates (electron-updater reading the GitHub Releases, install / notify / off by how the copy was installed, the restart prompt held back during play, the app's own /downloads link as its "Update"), code signing and notarization in CI, the releases repository, the site's /downloads page, running it against an export or a dev server, packaging with electron-builder, the smoke test, the Desktop app workflow, and what a games console would need instead. Use when the user mentions Electron, the desktop app, a native or packaged client, an installer, AppImage / dmg / exe, auto-update or updating the app, code signing, notarization, SmartScreen or Gatekeeper, releases, the downloads page, a static build or static export, `output: export`, pruning routes from a build, `connection()` in a page, Steam Deck, consoles or a PlayStation / Xbox / Switch build, signing in inside the app, or CI building the app.
---

# The desktop app (`apps/lorahworld-desktop`) and the static export

The desktop app is the web client, unchanged, in a window of its own:

```
apps/lorahworld-client ── bun run build:static ──▶ out/  (plain files + lorahworld-static-export.json)
                                                    │
apps/lorahworld-desktop  (Electron main process)    ▼
  game window  ── https://<site origin>/… ──▶ protocol handler ─┬─ /auth/session/* → the SDK's route handlers, run here
  (sandboxed page, no Node, no preload)                         ├─ any other path  → the export's files
                                                                └─ other origins   → the network (as the page's CORS request)
  sign-in window ── the auth server's pages, in a browser session of their own
```

There is no bridge between the page and the main process: no preload, no
IPC. The page finds out it is in the app only from its user agent
(`lib/desktop-app.ts`, `useIsDesktopApp()`), and all it does with that is
offer **Quit** on the title screen (`app/(index)/QuitGameButton.tsx` —
`window.close()` quits; a fullscreen window has no title bar and a gamepad
has no Alt+F4) and **Update** on a game server's refusal — a link to the
site's `/downloads`, which the shell answers with its updater (below).

## The static export (client)

`bun run build:static` (in `apps/lorahworld-client`, with the same
environment as `bun run build`: `SCHEMAVAULTS_CLIENT_APP_ID`,
`DEFAULT_GAME_SERVER_URL`, optionally `SITE_URL`) writes `out/`.

| File | Role |
| --- | --- |
| `scripts/build-static-export.ts` | Runs `auth-codegen`, copies the source to `.static-export/` **without what the plan prunes and without the unit tests**, runs `next build` there with `LORAHWORLD_STATIC_EXPORT=true`, writes the manifest, moves the result to `out/`. The working tree is never modified. The copy sits inside the client app so imports resolve through its `node_modules`. |
| `src/lib/static-export/static-export-plan.ts` | **What is pruned, as data**: the wiki, the offline character editor, the auth session route handlers (POST handlers cannot be exported), the manifest / icons / Open Graph image / robots / sitemap, `public/sw.js`. Each entry: path, the route prefixes that go with it, whether it is `keepable`, why. |
| `src/lib/static-export/static-export-build.ts` | `isStaticExportBuild()`, `isRouteInBuild(href)` — constants in every bundle (`NEXT_PUBLIC_LORAHWORLD_STATIC_EXPORT*`, set by `next.config.ts`). |
| `src/lib/static-export/renderAtRequestTime.ts` | What pages await **instead of `connection()`**: request-time rendering on the site, nothing in an export (whose pages are rendered once, with the build's environment). |
| `src/lib/static-export/static-export-manifest.ts` | Builds `out/lorahworld-static-export.json` (schema in `@lorahworld/common/StaticExport`): client version, build id, `site_origin`, the auth settings and session route paths. |

Rules that keep the client exportable:

- **A page or layout that reads the environment awaits
  `renderAtRequestTime()`**, never `connection()` directly. `cookies()`,
  `headers()`, server actions, redirects and non-GET route handlers cannot
  exist in an export at all: put them in a route the plan prunes, or do not
  add them.
- **Link to a prunable route only where `isRouteInBuild(href)` says it is
  there** (the title screen's wiki, offline editor and Desktop App links,
  the lobby sidebar's wiki item — `buildGameDashboardSidebarItems`).
- **`/downloads` is the site's only**: it asks GitHub for the latest release
  at request time, and in the app a link to it means "update" (the
  navigation guard hands it to the updater). The plan prunes it for good
  (`keepable: false`), and the smoke test checks it is a 404 in the app.
- **Offline play is never pruned.** `/play-offline` and `src/offline/` are
  part of every export — the game server it boots in a Web Worker is plain
  files too — so the app plays single-player with no account and no
  connection, and the title screen's Play Offline link needs no gate. Only
  the service worker that keeps the *site* on a device is left out. The
  plan's test fails if an entry ever takes offline play with it.
- **A new route that is not needed to play** goes in the plan. One that
  needs a server must go there (`keepable: false`), and whatever hosts the
  export has to answer for it.
- `LORAHWORLD_STATIC_EXPORT_KEEP=src/app/docs` (comma separated plan
  paths) keeps a `keepable` entry: the wiki, the offline character editor.
- The service worker is not registered in an export
  (`planServiceWorker`'s `shipsWorker`).

`next.config.ts` turns on `output: "export"` and unoptimized images for the
flag. Do not set `LORAHWORLD_STATIC_EXPORT` on the app's own tree: the
routes an export cannot hold are still there and fail the build.

## The shell (`apps/lorahworld-desktop/src/`)

Pure logic is in modules with no `electron` import, each with a test beside
it (`bun test` cannot import `electron`); the Electron-facing files are thin.

| File | Role |
| --- | --- |
| `main.ts` | The lifecycle: options, window state, the menu, single instance, start the export app (or the dev server app), an error dialog if it cannot. |
| `app/start-static-export-app.ts` | The composition: two browser sessions (`persist:lorahworld` for the game, `persist:lorahworld-sign-in` for the auth server's pages), the protocol handler, the window and its guard. |
| `app/start-dev-server-app.ts` | The window onto a running `bun run dev` client instead (development only). |
| `static-export/` | `load-static-export.ts` (the manifest), `resolve-static-file.ts` (`/game/lobby` → `game/lobby.html`, router data `.txt` files; refuses anything leaving the root), `content-types.ts`, `serve-static-export.ts` (the `Response`: CSP on pages, immutable caching for `_next/static`, 404 page). |
| `protocol/app-request-handler.ts`, `install-app-protocol.ts` | `session.protocol.handle(<scheme>)` on the game's session: app origin → session routes, then files; other origins → `session.fetch(…, { bypassCustomProtocolHandlers })` with the app's `Origin`. |
| `auth/auth-session-routes.ts` | Runs `@schemavaults/auth-server-sdk/auth-session-route`'s `token` / `whoami` / `logout` handlers — the ones the site's Next server runs — and carries the session cookie between them and the store. |
| `auth/session-cookie.ts`, `electron-session-cookie-store.ts` | `Set-Cookie` parsing; the cookie kept HTTP-only in the game session's cookie store. |
| `auth/electron-upstream-fetch.ts` | The routes' calls to the auth server, through `net.request`. |
| `auth/sign-in-window.ts`, `navigation/navigation-policy.ts`, `navigation/guard-main-window.ts` | Where each window may go (below). |
| `security/` | `content-security-policy.ts`, `permissions.ts` (pointer lock, fullscreen, clipboard write — nothing else), `harden-session.ts`. |
| `window/` | `main-window.ts`, `fullscreen-shortcut.ts` (F11, Alt+Enter, Ctrl+Cmd+F), `window-state.ts` (fullscreen remembered in `userData/window-state.json`), `application-menu.ts` (none on Windows / Linux: the default menu binds Ctrl+W and Ctrl+R). |
| `config/desktop-options.ts` | `--windowed` / `--fullscreen`, `--no-updates` (honoured packaged too: it only takes something away); and, **only when not packaged**, `--devtools`, `LORAHWORLD_DESKTOP_WEB_DIR`, `LORAHWORLD_DESKTOP_DEV_SERVER_URL`. |
| `updates/` | Keeping up with the releases (below): `update-mode.ts` (install / notify / off), `build-facts.ts` (what `electron-builder.cjs` wrote into the package), `update-status.ts` (when to ask, what `/downloads` does), `update-dialogs.ts` (the words), `detect-update-mode.ts` and `start-auto-updates.ts` (electron-updater, the Electron side), `release-feed.test.ts` (the config's feed and package names against `@lorahworld/common/DesktopRelease`). |

### Why the pages are served under the site's origin

The auth SDK builds the sign-in's `redirect_uri` from
`window.location.origin` (`<origin>/auth/authorize`), refuses a non-HTTP(S)
origin, requires HTTPS in production, and the auth server accepts only the
callback registered for the client app. So the app serves the export under
`manifest.site_origin` (`SITE_URL` at build time, default the production
site) by handling that scheme in the game's session: the page's origin,
storage and sign-in are the site's, and no request for the app's own origin
ever reaches the network (so the machine's proxy and DNS do not matter). A
custom scheme (`app://`) or a loopback server cannot sign in. To give the
app an origin of its own, register `<that origin>/auth/authorize` for the
client app at the auth server and build with `SITE_URL=<that origin>` — the
host name need not resolve.

### Signing in

1. The page navigates to the auth server. The game's window never loads
   another site's page: the guard stops the navigation and opens the address
   in the **sign-in window**, whose browser session shares nothing with the
   game's (and is not behind the protocol handler, so cookies, redirects and
   identity providers behave as in a browser).
2. The moment a navigation or redirect there points at the app's origin
   (the `/auth/authorize?authorization_code=…` callback), the window closes
   and the game's window loads that address. Closing the window by hand, or
   the page failing to load (a dialog says so), returns to the title screen.
3. The page redeems the code at `/auth/session/token` — answered in the main
   process, which calls the auth server with the page's `Origin` as the site
   does, strips the refresh token from the answer and keeps it in the
   session's cookie store (HTTP-only; encrypted on disk by the
   `enableCookieEncryption` fuse). `whoami` and `logout` work the same way.
4. Signing out also clears the sign-in session, so the next sign-in asks who
   is playing instead of resuming the auth server's own session.

A link to the app's own origin's `/downloads` (the site's downloads page,
not in the export) goes to the updater (`navigation-policy.ts`'s
`"downloads"`). Any other link (`https:` only) opens in the player's browser;
nothing else opens at all. Sign-in pages of identity providers that refuse embedded
browsers would need a system-browser flow with a redirect of its own.

### Pitfalls found the hard way

- **`protocol.handle` responses set no cookies and requests carry none, no
  `Origin` and no `Sec-Fetch-*`**: the browser adds those below the handler.
  The handler supplies what the route handlers need itself.
- **Passing the scheme's other requests through is not a browser request**:
  redirects are followed inside `net.fetch` (a page navigation would end up
  showing one URL's content under another), cookies ignore `SameSite`, and
  CORS is not applied unless the request names an `Origin`. Hence: other
  sites' *pages* never load in the game's session, and passed-through
  requests carry the app's `Origin` (which makes the network layer apply
  CORS, preflight included) and no credentials.
- **`net.fetch` with an `Origin` header becomes a CORS request**; the auth
  session routes need a plain server-to-server call that merely *sends* the
  header — `net.request` + `setHeader`.
- **A network failure must stay a network failure** (`Response.error()`):
  answering 502 made the connect page report an unreachable game server as
  "reachable, but down".
- **Do not call `app.enableSandbox()`**: it removes `--no-sandbox`, which a
  root user or a CI runner needs; every window sets `sandbox: true` itself.
- **Bun's `Request` does not model `credentials`**: pass it to
  `session.fetch`'s init, do not test it on the `Request`.
- `electron-builder.cjs` has a `publish` provider (GitHub) so it writes the
  update feed (`resources/app-update.yml`) and the metadata
  (`latest*.yml`, `.blockmap`s); every script and the workflow pass
  `--publish never`, so it never uploads (the workflow does). Its config is
  `electron-builder.cjs`, not YAML, so it can read the client's version and
  the signing settings; electron-builder finds that file name on its own.
- **electron-builder takes an empty `CSC_LINK` (or `WIN_CSC_LINK`) for a
  certificate**, and **`CSC_IDENTITY_AUTO_DISCOVERY=false` stops signing
  even with one** (no identity is looked up in the keychain it makes). So the
  workflow's "Configure signing" step exports only the credentials that are
  set, and turns discovery off only when it signs nothing.
- electron-builder skips signing in a build it detects as a pull request's;
  the workflow runs on pushes.
- **A macOS app must never ship unsigned.** Packaging rewrites Electron's
  signed bundle (the renamed executable, the Info.plist, the app's files,
  the fuses flipped in the framework binary), and electron-builder, finding
  no identity, skips signing — it has no ad hoc fallback of its own. Such an
  app runs where it was built, but once downloaded (quarantined) Gatekeeper
  calls it "damaged" and offers only the Trash; on Apple silicon there is no
  way past that. Releases up to 0.0.43 shipped so. `electron-builder.cjs`'s
  `macSigning()` signs ad hoc (`identity: "-"`, no hardened runtime — its
  library validation refuses Electron's framework under an ad hoc
  signature —, `timestamp: "none"`) whenever no certificate is given
  (`CSC_LINK`, or `CSC_NAME` for a keychain identity), and the workflow's
  "Verify the app's signature" step runs `codesign --verify --deep
  --strict` on the app inside the disk image (and `spctl --assess` once
  notarized). An ad hoc app opens after the player allows it once (System
  Settings → Privacy & Security → Open Anyway; a right click → Open before
  macOS 15) and is still "unsigned" to the updater (notify, not install).
- electron-updater bundles into `dist/main.cjs` like everything else (only
  `electron` and Node's own modules stay external), so it is a
  devDependency: a `dependencies` entry would make electron-builder collect
  `node_modules`.

## Running, packaging, CI

```bash
cd apps/lorahworld-client && bun run build:static        # the export → out/
cd apps/lorahworld-desktop
bun run launch                                           # build the main process, start against ../lorahworld-client/out
bun run launch -- --windowed --devtools
LORAHWORLD_DESKTOP_DEV_SERVER_URL=http://localhost:4268 bun run launch   # onto `bun run dev` (insecure dev auth works there)
bun run package:dir && bun run smoke --packaged          # the unpacked app, and the check that it starts
bun run package                                          # this platform's installers → release/
```

- A production export cannot use the insecure dev identity (it is compiled
  out of production builds): to play in the app against a local game
  server, use the dev server mode above; to see the game from an export
  without any server, Play Offline.
- Linux as root or in a container: add `--no-sandbox` (`bun run launch --
  --no-sandbox`); headless, run under `xvfb-run -a`, with
  `--use-angle=swiftshader --enable-unsafe-swiftshader` for WebGL.
- `bun run smoke` starts the app with a remote debugging port and a
  throwaway profile, connects with Playwright over CDP, and checks the title
  screen, the origin, the session routes (a signed-out `whoami` is a 401
  from the app itself), that offline play is on offer, the page routes, the
  CSP and that the page has no Node. It needs no network. To drive more of the app, connect the same way
  (`chromium.connectOverCDP`).
- To exercise the sign-in without the real auth server: a local HTTPS
  stand-in, `--host-resolver-rules="MAP <auth host> 127.0.0.1:<port>"`,
  `--ignore-certificate-errors` and `--no-proxy-server` on the app's command
  line. The callback's parameters are `authorization_code`,
  `challenge_time`, `state`, `iss`; `whoami` answers `{ success, user }`.
- `.github/workflows/desktop.yml`: one Linux job builds the export and the
  main process bundle (both platform-independent); a job per platform signs
  (when its credentials are set), packages them with `electron-builder` and
  runs the smoke test (`--no-updates`) on the packaged app. Triggered by
  changes to the shell, the client's pages, the export tooling or the
  client's version, and by hand. Repository variables `SITE_URL`,
  `DEFAULT_GAME_SERVER_URL` and `SCHEMAVAULTS_CLIENT_APP_ID` override what
  the export is built for, `LORAHWORLD_STATIC_EXPORT_KEEP` what it keeps,
  and `LORAHWORLD_DESKTOP_RELEASES_REPOSITORY` where releases go. The
  signing secrets and variables are listed at the top of the workflow and in
  README.md ("Signing").

## Versions and releases

- **The app's version is the client's**: `apps/lorahworld-client/package.json`.
  `electron-builder.cjs` reads it into `extraMetadata.version` (the shell's
  own `package.json` version is a placeholder), so the installers, the app's
  `app.getVersion()` and its user agent carry it — and the pages present the
  same version to game servers in every handshake (`lib/client-version.ts`,
  inlined by `next.config.ts`). `src/app/release-version.test.ts` keeps the
  two the same.
- **Publishing**: the workflow's build job reads the version and, on main,
  checks the releases repository for a release tagged `v<version>`; if
  there is none, the `release` job — after all three platforms packaged and
  started — runs `gh release create v<version>` (on that commit, with
  GitHub's generated notes, when the releases repository is this one) with
  the installers and the update metadata (not the smoke screenshots or the
  signing markers), and notes saying which platforms are signed. `gh`
  uploads the files to a draft and publishes it after, so an installed app
  never sees a release without its feed. Releasing is
  bumping the client's version and merging it to main. Main's runs are never
  cancelled, and the release job checks again before creating, so a queued
  run cannot publish twice. Nothing is published from other branches.
- **The releases repository** (`@lorahworld/common/DesktopRelease`):
  this one, or `LORAHWORLD_DESKTOP_RELEASES_REPOSITORY` (`owner/repo`) —
  read by the workflow (where to publish), `electron-builder.cjs` (the
  app's update feed) and the site (what `/downloads` lists). It must be
  **public**: players download without a GitHub account, electron-updater's
  GitHub provider reads public releases without a token, and the page asks
  GitHub's API without one. A private source repository can publish to a
  public releases-only repository (the workflow then needs
  `LORAHWORLD_DESKTOP_RELEASES_TOKEN`). No bucket or CDN: GitHub serves the
  files.
- **The release's files**: the installers, plus the update metadata
  (`latest.yml` — Windows, `latest-mac.yml`, `latest-linux.yml`) and the
  `.blockmap`s for differential downloads. The release job refuses to
  publish without all three feeds. Package names are
  `Lorahworld-<version>-<platform>-<arch><suffix>`; the formats are a
  registry, `DESKTOP_DOWNLOAD_FORMATS` in `@lorahworld/common/DesktopRelease`
  (label, description, whether it updates itself, the one offered first),
  and `release-feed.test.ts` fails if a package the config names is not in
  it.
- **Updates** (`src/updates/`): `update-mode.ts` decides once at start —
  **install** for the Windows installer's copy (its uninstaller is beside
  the executable), the AppImage (`$APPIMAGE`) and a signed macOS app (the
  package's `lorahworld.signed`, written by `electron-builder.cjs` from the
  credentials it was given — macOS installs updates only over a signed app);
  **notify** for the portable Windows `.zip` and an unsigned macOS app (a
  dialog offering the site's `/downloads`); **off** from source, for the
  `.tar.gz` (electron-updater reads the feed only as an AppImage), without
  a feed, or with `--no-updates`. A look 15 s after start and every 4 hours;
  in install mode the download runs in the background and installs on quit
  (`autoInstallOnAppQuit`), and once it is downloaded the player is asked
  "Restart now / Later" — once per version, and not while the window is on
  `/game/play` or `/play-offline` (asked when it navigates away).
- **Refusing old apps**: a game server refuses client versions older than
  its built-in minimum (or outside its `ACCEPTED_CLIENT_VERSIONS`); when to
  raise that minimum is the `client-versions` skill. The app shows the
  refusal with an **Update** button: a link to `/downloads`
  (`DESKTOP_APP_DOWNLOAD_URL` in `lib/desktop-app.ts`), which the guard
  hands to the updater — restart into a downloaded update, say a download is
  under way, or open the site's `/downloads` in the player's browser (and
  look again).
- **The site's `/downloads`** (`app/downloads/`,
  `lib/desktop-downloads/`): the latest release from GitHub's API, cached
  ten minutes (`fetch`'s `revalidate`), each platform's packages through the
  format registry, the reader's platform first (`detect-desktop-platform.ts`
  — none on a phone, a tablet or a Chromebook). It says there is nothing to
  download when the API has no release for it (none yet, or the repository
  is private). Linked from the site's title screen, listed in the sitemap.
- **Signing**: when the credentials are set (the workflow's header, and
  README.md "Signing"): macOS with a Developer ID certificate and
  notarization (electron-builder's default hardened-runtime entitlements),
  and ad hoc without one (see *Pitfalls*; the release notes then tell
  players how to allow it — each platform job records `signed-<platform>.txt`
  and `notarized-<platform>.txt` for the release job);
  Windows with Azure Trusted Signing (`win.azureSignOptions`, from the
  `AZURE_TRUSTED_SIGNING_*` variables) or a certificate file. Once a signed
  Windows version is installed, electron-updater accepts only installers
  signed by the same publisher (`publisherName` in its `app-update.yml`).
  `LORAHWORLD_DESKTOP_REQUIRE_SIGNING=true` makes an unsigned macOS or
  Windows build fail.

## Consoles

Electron runs on Windows, macOS and Linux — which includes the Steam Deck
(the AppImage, with a gamepad; see `gamepad-controls`). It does not run on
a PlayStation, an Xbox or a Switch: those take software built with the
platform holder's SDK, under their developer programs, and none of them
ships a Chromium to put an Electron app on. The PlayStation's own WebKit
port has had WebGL turned off since 2021 (WebKit bug 224562), so the web
client cannot draw in the PS5's browser either. A PS5 *controller* works in
the app today, through the Gamepad API.

What a console port could start from: the static export, on any platform
whose SDK offers a web view with WebGL2 and the Gamepad API (it is a folder
of files plus the three auth session routes its host must answer — the
manifest names them); and, for a native client, the game logic itself —
`@lorahworld/common` and `@lorahworld/game-server` are TypeScript that
runs wherever a JavaScript engine does, with the renderer, the input and
the audio (all browser APIs today) as the part to rewrite.
