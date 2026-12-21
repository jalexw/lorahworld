---
name: offline-play
description: Lorahworld's offline single-player mode and PWA — the game server running inside the browser (the `@lorahworld/game-server` package's local host: in-memory socket transport and storage, worlds run in-process, booted in a Web Worker by the client), the `/play-offline` page (setup form, session, paused panel, all on one page), how the game's connection is handed a local socket instead of Socket.IO, the `GameExitContext` that replaces navigations, and the service worker (`public/sw.js`) with its build-time precache manifest, registration, update behaviour and the "downloaded" hint. Use when the user mentions offline play, single-player, playing without a server or connection, the local game server, PWA, installing the app, the service worker, precaching, caching, "works offline", `/play-offline`, or a Web Worker failing to start from the cache.
---

# Offline play (`apps/lorahworld-client/src/offline/`, `packages/lorahworld-game-server/src/local/`)

Offline, the game is the online game with a different server behind the
socket: the same `@lorahworld/game-server` package the dedicated server
runs (see the `game-server` skill), hosted in a Web Worker of the page.
Nothing above `GameServerConnection` knows the difference — the stores, the
HUD, prediction and every socket event are the online game's. **Nothing is
saved**: storage is in memory, so each session starts a new world.

```
page (main thread)                                  Web Worker (offline/local-game-server.worker.ts)
GameServerConnection ── LocalClientSocket ══ postMessage ══ serveLocalGameServer(self)
   (lib/, unchanged)      (package local/)     packets        └─ createLocalGameServer
                                                                  ├─ LocalSocketServer          (transport)
                                                                  ├─ InMemoryGameServerStorage  (storage)
                                                                  └─ in-process world runtime ── worlds over MessageChannels
```

## The local host (`packages/lorahworld-game-server/src/local/`)

| File | Role |
| --- | --- |
| `create-local-game-server.ts` | `createLocalGameServer({ tutorial, adminUids, config })`: default config (`max_players: 1`, name `lorahworld-local`) + the three local pieces → `createGameServer`. `close()` is for hosts sharing its thread (tests). |
| `LocalSocketServer.ts` | The `IGameServer` transport in memory: sockets, rooms, acknowledgements. `connect(handshake, send)` announces a socket (its `data.uid` is the handshake's — it is the player's own server, nothing authenticates). |
| `local-socket-protocol.ts` | The packets: `connect` / `event` (+ `ack_id`) / `disconnect` one way, `connected` / `event` / `ack` / `disconnected` the other. Structured-cloned, so packed terrain's typed arrays arrive intact. |
| `local-game-server-worker.ts` | `serveLocalGameServer(scope)`: the worker's body. `boot` builds the server; packets that arrive first are queued. One connection at a time (a reconnect replaces it). |
| `LocalClientSocket.ts` | The page's end: the slice of a socket.io-client `Socket` the game uses (`on` / `off` / `emit` with acks / `timeout(ms).emit` / `connect` / `disconnect` / `connected` / `id`, and `emitEvent` so the client's socket profiler wraps it). `terminate()` ends the worker. |
| `in-process-world-worker.ts`, `in-process-world-runtime.ts` | Worlds on the server's own thread, each behind a `MessageChannel` (cloned, asynchronous — the same contract as a worker thread). No terrain or block persistence (`persistsWorldEdits: false`): worlds are told not to post chunks / edits, and non-dungeon worlds are kept running while empty so builds survive a trip to a dungeon. Character states and dungeon progress go to the in-memory storage through the usual persistence queue. |
| `LocalGameServer.test.ts` | The whole thing end to end over a loopback "worker": connect, create a character, join, spawn, terrain, ticks, an acked admin command, the tutorial routing. |

Anything the package needs from a host must work here too: when adding to
`IGameServerStorage`, implement it in `InMemoryGameServerStorage`; when the
handlers start using more of the Socket.IO server, add it to
`GameServerTransport.ts` and `LocalSocketServer`; when the client starts
using more of its socket, add it to `LocalClientSocket`.

**Nothing in the two packages is named like a React hook** (`useSomething`).
Under `next dev`, Fast Refresh takes a call to such a name for a hook call
and wraps the inline callback that makes it; in the worker, where Fast
Refresh is not installed, the wrapper returns nothing in the callback's
place — `x is not a function` from inside a loop, in dev mode only, and
only offline (the dedicated server never sees the transform). Each
package's `tests/worker-safe-names.test.ts` scans its source for the shape.

## The client (`apps/lorahworld-client/src/`)

| File | Role |
| --- | --- |
| `offline/local-game-server.worker.ts` | The worker module: one call to `serveLocalGameServer`. |
| `offline/connect-local-game-server.ts` | Creates the worker and a `GameServerConnection` whose socket is a `LocalClientSocket` (the connection's optional `createSocket` argument). The offline player is the admin of their own server. |
| `offline/OfflineGameSession.tsx` | One session: the connection, the contexts the `/game` layout supplies online (connection settings, active uid, connection ref), the connection-wide watchers, and the session's character (created on the fresh server, then selected). Unmounting terminates the worker. It puts back the online game's selected character afterwards (that store is persisted and shared). |
| `offline/PlayOfflineView.tsx` | The page's state: setup form → running game ↔ paused panel (continue / end this world). One page on purpose: moving between its screens fetches nothing. |
| `offline/OfflineGameSetupForm.tsx`, `offline-look-choices.ts`, `OfflineGamePausedPanel.tsx` | Name, look (the player's last / saved look, the presets, a random roll — pure choice logic, tested), the tutorial toggle. |
| `offline/offline-game-settings.ts`, `useOfflineGameSettingsStore.ts` | What the last game was started with, and the offline player's uid, in localStorage. |
| `app/play-offline/` | The route (the play page's viewport). |
| `app/(authenticated)/game/play/GamePlayView.tsx` | The running game from loading screen to world, shared by `/game/play` and the offline page. |
| `contexts/GameExitContext.ts`, `hooks/useLeaveGame.ts` | Where "Leave Game", the loading screen's cancel, a deleted world and the chat's `/exit` go: router navigations online, state changes offline. **Never navigate with the router from inside the game** — use `useLeaveGame()` / `useLeaveGameServer()`. |

## The PWA (`public/sw.js`)

- **Precache manifest.** `bun run build` ends with
  `scripts/write-offline-precache-manifest.ts`, which lists every file under
  `.next/static` and `public/` into `.next/static/lorahworld-precache.json`
  (pure builder + tests: `lib/offline-precache/precache-manifest.ts`; it also
  names the pages kept offline — `/`, `/play-offline`,
  `/offline-character-appearance-editor` — and the fallback page). It lives
  in `.next/static` so it ships wherever the build's assets do.
- **Install** downloads all of it (an asset already in an older build's
  cache is copied, not refetched); it fails — and is retried next visit —
  unless every asset and the offline page were kept.
- **Fetch.** Built assets (`/_next/static/`): cache first. Navigations:
  network first; with no connection the kept page, or a redirect to
  `/play-offline` for any other. Router payloads (`RSC`) and `/auth/` are
  never touched. Everything else: network, falling back to what was kept.
- **Cached responses are re-wrapped** (`answerFromCache`): a cached
  `Response` remembers the URL it was downloaded from, and a Web Worker
  started from it would lose the fragment where Turbopack passes its
  bootstrap config ("Missing worker bootstrap config").
- **Registration** (`components/service-worker/ServiceWorkerRegistration.tsx`,
  plan in `lib/offline-precache/service-worker-registration.ts`): production
  builds only, as `/sw.js?build=<NEXT_PUBLIC_LORAHWORLD_BUILD_ID>` (set in
  `next.config.ts`) so each build installs a fresh worker; under `next dev`
  any worker is unregistered. A new worker takes over once the old build's
  tabs have closed (no `skipWaiting`), so a page never mixes builds.
- `hooks/useOfflineReady.ts` (a worker is active = the download finished)
  drives the index page's "downloaded" hint (`app/(index)/PlayOfflineLink.tsx`).
  Links that must work offline are plain `<a>`s: the router's payload fetch
  cannot be answered offline.
- **No service worker in a static export — but offline play is there.**
  The desktop app's build (`bun run build:static`, see the `desktop-app`
  skill) leaves out `public/sw.js`: its host already has every file, so
  `planServiceWorker` registers nothing there (`shipsWorker: false`). The
  `/play-offline` page and everything under `src/offline/` are part of
  every export, and the title screen offers Play Offline in the app as on
  the site: the packaged game plays single-player with no account and no
  connection. Keep the page exportable (the `desktop-app` skill's rules) —
  it must never come to need the service worker or a server.

## Verifying

```bash
bun test packages/lorahworld-game-server/src/local        # the local server, end to end
bun test apps/lorahworld-client/src/offline apps/lorahworld-client/src/lib/offline-precache
```

In a browser: `/play-offline` works under `bun run dev` with no game server
or database. The service worker needs a production build —
`cd apps/lorahworld-client && bun run build && SCHEMAVAULTS_APP_ENVIRONMENT=development NODE_ENV=production bunx next start -p 4268`
(the `production` auth environment refuses plain http) — then load `/`,
wait for `navigator.serviceWorker.ready`, cut the network (Playwright's
`context.setOffline(true)`) and play.
