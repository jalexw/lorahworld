---
name: game-server
description: How the Lorahworld game server is put together — the `@lorahworld/game-server` package and what its hosts supply (sockets, storage, world runtime), the dedicated server app around it, world workers and WorldManager, the tick-based authoritative game loop (input queues, simulate, post-tick broadcast, tick hooks), per-player rooms, the serialized world persistence queue, the periodic autosave of players' state, the graceful shutdown on SIGTERM / SIGINT, the Postgres tables and query modules, socket auth / insecure-dev auth / the game server password middleware / the client version gate (ACCEPTED_CLIENT_VERSIONS), server config env vars, and the HTTP healthcheck routes. Use when the user mentions the game loop, ticks, a world worker, WorldManager, WorldHandle, persistence, saving, autosave, shutdown, restarts, signals, the database schema or a table, migrations, auth middleware, the server password, client versions or refusing outdated clients, config/env vars, or healthchecks.
---

# Game server (`packages/lorahworld-game-server/src/` + `apps/lorahworld-server/src/`)

## The package and its hosts

The game server is a library, **`@lorahworld/game-server`**
(`packages/lorahworld-game-server`): the world manager, the game loop, the
socket event handlers, the admin and dungeon controllers. It knows nothing
about Socket.IO, Postgres or threads — its host hands it three things, and
`create-game-server.ts` (`createGameServer`) assembles the rest the same way
for every host:

| The host supplies | Interface | Dedicated server (`apps/lorahworld-server`) | Offline play (`local/`, run by the client) |
| --- | --- | --- | --- |
| the sockets | `transport/GameServerTransport.ts` (`IGameServer`: the slice of a Socket.IO server the handlers use) | the real Socket.IO server (`lorahworld-server.ts`), behind the auth / password middlewares | `local/LocalSocketServer.ts` (rooms and acks in memory, fed by `local-socket-protocol.ts` packets) |
| the storage | `storage/IGameServerStorage.ts` (worlds, dungeon records, characters, character states, admins) | `db/DbGameServerStorage.ts` (the query modules under `db/queries/`) | `storage/InMemoryGameServerStorage.ts` |
| the world runtime | `world/world-runtime.ts` (`IWorldRuntime`: start a world's worker, load its row + terrain, its persistence queue) | `world/world-runtime.ts` in the app: a Bun worker thread per world (`world/world.worker.ts`) and Postgres | `local/in-process-world-runtime.ts`: worlds in-process, nothing persisted |

Besides the world machinery, `createGameServer` keeps every client's
player list current (`socket-handlers/server-info/ServerPlayerListBroadcaster.ts`,
told by `WorldManager`'s `onPlayersChanged` and by each connection and
disconnection; see `social`). `local/SocialFeatures.test.ts` drives two
players through the whole server in-process (the list, a whisper, emotes) —
the pattern for any end-to-end test that needs more than one player.

The package is consumed from its built `dist` like the common package
(`cd packages/lorahworld-game-server && bun run build` after changing it; the
root `bun run dev` / `typecheck` / `test` build it first). It must stay
runnable in a browser worker: no `node:` / `bun` imports outside tests and
`perf/bench/`, no `process.env`, logging through `utils/logger.ts` (the host
installs its logger with `setGameServerLogger`; the dedicated server
installs winston's on the main thread and in every world worker). Config is
the shared `LorahworldServerConfig`: the dedicated server reads its own from
the environment (`apps/lorahworld-server/src/utils/config.ts`, the single
place env vars are read), anything else starts from
`config/default-game-server-config.ts`. See the `offline-play` skill for the
local host and the client around it.

## Process layout (dedicated server)

```
main thread: apps/lorahworld-server main.ts ── Socket.IO + Postgres ── createGameServer(...)
   ├─ setup-client-version-middleware.ts         (app; runs first)
   ├─ setup-game-server-password-middleware.ts   (app)
   ├─ setup-auth-middleware.ts / setup-insecure-dev-auth-middleware.ts   (app)
   ├─ setup-connection-handlers.ts               (package; attaches socket-handlers/registry.ts: one module per event)
   └─ world/WorldManager.ts ──▶ world/WorldHandle.ts ──▶ world worker (one per world)
                                                        └─ world/world-worker.ts ── game-loop/GameLoop (ticks)
```

- The app's `main.ts` boots: loads the config, runs migrations, sets up Socket.IO and its middlewares, then calls `createGameServer`, which ensures the default world exists (`WORLD_ID` env, default `lorahworld`; `DEFAULT_WORLD_ID` may name a test world — see the `terrain` skill) and, while `TUTORIAL_WORLD` is enabled, the tutorial world's (see `tutorial`), seeds admins from `ADMIN_UIDS`, drops the dungeon worlds left from the last run (`dungeons/DungeonController.ts`, see `dungeons`), and wires the controllers and connection handlers. `main.ts` then serves HTTP.
- `world/WorldManager.ts` owns socket ↔ world associations, joins (loading the character and its persisted state from the storage and forwarding both into the worker — a character new to the server goes into the tutorial world instead, see the `tutorial` skill), leaves, pending world swaps, closing worlds, and relaying worker broadcasts to rooms (`world/room-names.ts`: a world room plus a per-player room for heavy/private payloads). The class is a facade over `world/world-manager/`: its state (`WorldManagerState.ts`: the live worlds and the worlds being deleted in `WorldHandles.ts`, the sockets' associations, `PendingWorldSwaps.ts`, `PlayerModes.ts` — god mode and game mode following a player —, `PendingLeaveSaves.ts`), the flows over it (`join-world.ts` with `join-loading.ts` and the pure `join-destination.ts`; `world-exits.ts` — leave, `closeWorld`, shutdown; `world-swap.ts`), the pure lookups of who plays where (`connected-players.ts`) and the uid-stamped inputs (`stamped-world-input.ts`, behind `WorldManager.forwardInput`).
- `parties/` (`PartyBook`, `PartyController`) keeps the parties on the main thread — they span worlds — and tells each world its players' parties (`WorldManager.setPlayerParty`, and `getPlayerPartyId` with every join); see the `social` skill's *Parties*.
- `world/WorldHandle.ts` wraps one worker: posts `TMainToWorkerMessage`s, receives `TWorkerToMainMessage`s (`world/world-messages.ts`), settles admin-command promises (with `ADMIN_PLAYER_COMMAND_TIMEOUT_MS`), and awaits queued persistence on shutdown. A runtime that persists no terrain or block edits (`persistsWorldEdits: false`, offline play) keeps its non-dungeon worlds running while they are empty, since their builds live nowhere else.
- `world/world-worker.ts` (`startWorldWorker(scope)`) is the world's side of that conversation: it runs the `GameLoop` behind any message port. The app's `world/world.worker.ts` hands it the Bun worker's global scope; `local/in-process-world-worker.ts` one end of a `MessageChannel` on the host's own thread.
- The runtime's `createWorker` / `loadTerrain` load the world's stored row, terrain and blocks into the worker's init message. **Workers never touch the storage**: anything needing it (character ownership, admin checks, portal destination existence, world existence) is resolved on the main thread first.

## Game loop (`game-loop/`)

Default 40 ticks/sec. Per tick (`game-tick.ts`): process inputs → simulate → broadcast, plus chunk-border detection for streaming.

| File | Role |
| --- | --- |
| `game-loop.ts` | The loop and its input queues (join, leave, every movement input in arrival order, terrain queries, discrete action queue), and the `TerrainQueryQueue` of chunks those queries still owe, answered a budget's worth per tick (see `terrain`). |
| `process-inputs.ts` | Dispatches inputs to the shared `GameStateBuilder` (`packages/lorahworld-common/src/GameState/game-state-builder.ts`); movement inputs are queued per player (`queuePlayerInputs`) for the simulation to consume one per fixed physics step (`GameState/simulation/player-input-queue.ts`: a small jitter buffer that holds the last input when empty and trims a late burst from the front, so the acknowledged `last_input_sequence` always names the state the client predicted for it); leaving players' inputs are filtered, except admin player commands, which are always answered. |
| `simulate/simulate.ts` | Physics + combat + mobs + projectiles + weather + farming growth + structure garrisons + dungeons (the roster, the exit rift, overworld rifts) + dropped items + portal contact detection, all in the shared builder / `GameState/simulation/*`. |
| `post-tick-broadcast.ts` → `post-tick-broadcast/` | Turns state and the drained logs into socket events. `post-tick-broadcast/post-tick-broadcast.ts` is the orchestrator: it builds one `IBroadcastContext` a tick (`broadcast-context.ts`: broadcaster, final state, the tick's stamps, the skills sent once a tick) and calls the parts in a fixed order — the world's player list and arrivals (`broadcast-world-players.ts`), `timeSync` (`broadcast-time.ts`), positions and player states (`broadcast-players.ts`, from the pure `player-movement-event.ts` / `player-state-event.ts`; an unseen player's whereabouts to themselves alone, `whereabouts-audience.ts`), mobs (`broadcast-mobs.ts`), then each drained log — combat, block edits, inventory (one table of handlers per log kind, `dispatch-by-kind.ts`; snapshots once a tick, `once-per-tick.ts`, `dedupe-inventory-log.ts`), dungeon, tutorial, NPCs, emotes (`playerEmoted` to the world; see `social`), spawn points, fishing, quests (`broadcast-<part>.ts`) —, the catch-up for arrivals, spawns (`broadcast-spawns.ts`) and last hands terrain to `stream-terrain.ts`: chunks streamed (unicast) to players who joined or crossed a chunk border, and terrain queries answered within the tick's budget (`terrain-queries/`). One `TerrainMap` per tick so a chunk is generated (and persisted) once. A new event is one more part (or one more kind in a log's table). |
| `broadcast-terrain-data.ts`, `chunk-payload.ts`, `load-user-chunk.ts`, `gather-players-who-changed-chunks.ts` | Chunk streaming helpers. Payloads are packed in the worker and, on the dedicated server, wrapped as Buffers on the main thread before emitting (the runtime's `socketBinary`, the app's `world/socket-binary.ts`; see `socket-events`). |
| `IGameTickHooks.ts` | Hooks the worker wires: `onChunkTerrainGenerated`, `onBlockEditsApplied` (→ persistence), `onPlayerStateSnapshots` (what players who left this tick carried → persistence), `onPortalContacts` (→ swap controller), `onDungeonLog` (a dungeon's progress → `persistDungeonProgress` → the persistence queue; rifts opened / closed → `dungeonPortals` → the main thread's `DungeonController`), `onAdminPlayerCommandResults` (fired after the broadcast so effects reach clients first), plus start/finish lifecycle hooks. The loop's `onStopped(state)` receives the state it stopped on, which the worker snapshots so everyone still inside a world that is deleted or shut down is saved too. |
| `tests/NoOpGameTickStateBroadcaster.ts`, `tests/test-config.ts` | Test broadcaster and the default config the suites run with; the `GameTick*.test.ts` files run real ticks in-process. |

Game logic itself lives in the common package so the client can predict with the same physics; see the `socket-events` skill for the input → simulation → broadcast wiring recipe.

Every loop runs with a profiler (`IGameLoopProfiler`, the worker's `WorldLoopProfiler`): the scheduler brackets each tick, the pipeline's phases and the shared simulation / terrain code report spans into it, and it posts a `perfReport` to the main thread once a window and warns about over-budget ticks. See the `server-performance` skill.

## Persistence

All of a world's terrain/block writes — and the state of players leaving it — go through `terrain/WorldPersistenceQueue.ts`: one serial queue per world, applied in game-loop order (so a break of a freshly generated tree block can never be overtaken by the chunk's INSERT and resurrect on reboot). Each chunk's terrain + generated blocks are one transaction; failed writes retry with backoff (writes are idempotent) before being dropped with an error. Chunks are deterministic from the world id + generator, so a chunk is only ever generated once.

**Player state across leave and join.** When a player leaves, the builder snapshots what they carried (inventory, stats, worn equipment, skill tree progress, and — if alive — vitals and position; shared shape and pure helpers in the `inventory-and-items` skill, "Persistence across leave and join"); the tick hands the snapshots to `onPlayerStateSnapshots`, the worker posts a `persistPlayerStates` message, and the handle queues one `saveCharacterState` upsert per snapshot (keyed by character id, `character_states` table). On shutdown the worker snapshots everyone still in the state before acking `stopped`, so the writes flush with the world (`WorldHandle.close()` resolves after that flush — a deletion saves the kicked players before their world's rows go). A player who has joined but not spawned yet (the respawn delay after a join) is snapshotted with the vitals and spot their first spawn is to resume from (`player_resume_states`), so a quick leave — or an autosave in that moment — never sends them back to the spawn at full health. On join, `WorldManager.join` loads the row through `characters/ICharacterStateStore.ts` and sends it as `WorldJoinRequest.persisted_state`. Because a leave is only processed on the world's next tick and the write lands later still, the manager first awaits the departed player's save (`WorldHandle.awaitPlayerStateSaved`, bookkeeping in `world/PendingPlayerStateSaves.ts`, capped by `PLAYER_STATE_SAVE_TIMEOUT_MS`): a world swap is exactly a leave followed by an immediate rejoin, and without the wait it would load the row from before the save. A row that fails to load or validate (say an item type that no longer exists) is logged and the join proceeds fresh rather than locking the character out.

## Autosave and graceful shutdown

Players' state is written when they leave a world and when a world stops with them in it; two things make sure that happens, or nearly, however the server goes down.

**Autosave** (so a crash loses at most one interval). `createGameServer` starts `world/player-autosave-timer.ts` (`autosaveIntervalMs`, default 60 s, 0 = off — the dedicated server's `AUTOSAVE_INTERVAL_SECONDS`; the offline host turns it off, nothing outlives its page). Each interval `WorldManager.autosaveNow()` posts an `autosave` message to every *ready* world (`WorldHandle.requestAutosave`); the worker flags it and, in its `onFinishTick` hook, `world/player-state-autosave.ts` (`PlayerStateAutosave`, pure) snapshots the players whose state changed since it last saved them (a fingerprint per uid; players who left are forgotten, so a return writes afresh) and posts `autosavePlayerStates`. The handle queues those writes on the world's persistence queue like a departure's — **but settles no pending save**: a rejoin waits only for the departing player's own `persistPlayerStates`, which the worker always posts (and the queue always writes) after any autosave taken while they were in. Settling on an autosave would let a world swap load the row from before the leave (`WorldManager.test.ts` pins this).

**Graceful shutdown** (so a restart loses nothing). `IGameServerInstance.shutdown()` (idempotent) sends every socket the `serverShuttingDown` notice and a `serverMessage` (`DEFAULT_SHUTDOWN_ANNOUNCEMENT`, for clients from before the shutdown screen; the chat shows it as "[SERVER]"), stops the autosave and the perf windows, and awaits `WorldManager.shutdown()`: from then on joins are refused (`SERVER_SHUTTING_DOWN_JOIN_REJECTION`, also re-checked after a join's character loads so no world spawns late), every socket's association is dropped, and every world is `close()`d — its loop stops, `onStopped` snapshots everyone still in it, and the handle resolves once its queue has flushed (a worker that never acks within `GRACEFUL_STOP_TIMEOUT_MS` is terminated, and the autosave is what is left). Dungeon worlds whose rifts close as their worlds stop are not dropped then (`DungeonController` checks `isShuttingDown`): the next boot's `purgeDungeonsAtBoot` does it. The local host's `close()` is the same `shutdown()` without the announcement.

**What a connected player sees.** `app/(authenticated)/game/ServerShutdownGate.tsx`, mounted in the online game's connection providers, swaps whatever page the player is on (the welcome flow, the lobby pages, the world) for `components/server-shutdown/ServerShutdownScreen.tsx` on the title screen frame. The phases are the pure reducer in `lib/ServerShutdown.ts`: the notice → *saving*; the server's own disconnect after it ("io server disconnect", sent only once every world has saved) → *closed, saved*; any other drop after the notice (the shutdown overran its deadline) → *closed, not confirmed*, and the screen says the last minute or so may be lost; an unannounced server disconnect → *closed, not confirmed*. Any other drop while connected is still left to Socket.IO's reconnection. Once closed the gate stops the socket reconnecting behind the screen, and the screen polls the healthcheck every 3 s (`useGameServerStatus`'s `pollIntervalMs`, the readout shared with `/connect`); as soon as the server answers `online` it reloads the page the player was on, which reconnects from the saved connection settings and, on `/game/play`, rejoins with the saved selected character. "Leave server" goes to `/connect`. Offline play never mounts the gate (its host's `close()` announces nothing).

The dedicated server's side is `apps/lorahworld-server/src/graceful-shutdown.ts`: `createGracefulShutdown` + `installShutdownSignalHandlers` (SIGTERM, SIGINT), installed in `main.ts` right after the DB handle. It runs the steps once — `gameServer.shutdown()`, `disconnectSockets(true)`, `httpServer.stop(true)`, `dbh.destroy()` — then exits 0; a second signal exits 1 at once, and so does overrunning `SHUTDOWN_TIMEOUT_SECONDS` (default 20; both settings parsed in `utils/shutdown-config.ts`). While it runs, a Socket.IO middleware registered ahead of the password gate refuses new sockets and `/lorahworld.healthz` answers `503 {"status":"shutting_down"}`. In the container the server is PID 1, which gets no default SIGTERM handling — without the handler Docker would wait out its grace period and SIGKILL it — so the compose services set `stop_grace_period: 30s`, above the shutdown timeout.

## Database (`apps/lorahworld-server/src/db/`)

The dedicated server's storage: Postgres via `@schemavaults/dbh` (Kysely). Migrations in `db/migrations/` (compiled by `build:migrations`; they import `sql` via the `@/sql` alias) — use the `database-migrations` skill for authoring them. Table typings in `db/tables/`, queries one-per-file under `db/queries/<table>/`.

| Table | Contents |
| --- | --- |
| `worlds` | id, name, terrain generator the world was created with, `time_epoch_ms` (creation time; never rewritten), last manual time override (`time_override_*`), `mob_spawning` (`standard` \| `peaceful` \| `no-mobs`), `mob_despawning` (`distant` \| `never`), `inventory_on_death` (`keep_all` \| `drop_all` \| `keep_equipment`, what a killed player's pockets do), `ground_friction` / `air_friction` (per-second movement friction, see the `worlds-and-admin` skill), `dungeon_portals` (`enabled` \| `disabled`, migration `00020`). |
| `world_dungeons` | What makes a world a dungeon (PK `world_id` → `worlds.id` ON DELETE CASCADE, migration `00021`): `dungeon_type_id`, `return_world_id` / `return_position` (where the exit rift leads), `slain_spawn_ids` `jsonb`, `cleared_at`. Written by `createDungeonWorld` and, through the persistence queue, `saveWorldDungeonProgress`; see `dungeons`. |
| `world_terrain` | One row per terrain definition keyed `(world_id, chunk_x, chunk_y)`, definition as `jsonb`. |
| `world_blocks` | One row per occupied voxel cell, PK `(world_id, x, y, z)` + denormalized chunk coords; `placed_by_uid` null for generated blocks; `portal_destination` (nullable, deliberately not a FK); `growth_stage` (nullable, a crop's or bee hive's stage — migration `00019`, see `farming`); `facing` (nullable text, an orientable block's side — stairs, chests) and `contents` (nullable `jsonb`, a chest's slots) — migration `00022`. Every write and the load go through `db/queries/world-blocks/world-block-row-mapping.ts` (`worldBlockRowColumns` / `worldBlockFromRow`: a stray value on the wrong type is dropped, an unknown facing or contents failing the item schema are dropped with a warning — an empty chest — rather than taking the world down). Upsert on place and on a `blockUpdated` (a growing block's stage, a chest's contents after a `chestTransfer`), delete on break. |
| `characters` | Playable characters: `owner_uid`, globally unique `name`, `appearance` `jsonb`, `tutorial` (`pending` \| `completed` \| `skipped`, migration `00025` — see the `tutorial` skill). |
| `character_states` | What a character carries between visits, one row per character that has left a world (PK `character_id` → `characters.id` ON DELETE CASCADE): `inventory` and `stats` `jsonb`, nullable `equipment` `jsonb` (what they wear; null on rows saved before equipment existed, which are granted the starter outfit on their next join), nullable `skills` `jsonb` (skill tree experience and ranks, see `skill-trees`; null until a character first trains), nullable `health` / `mana` / `world_id` / `position` (null when they left dead), nullable `tutorial` `jsonb` (their place in the tutorial when they left it partway; migration `00025`), nullable `dungeons_cleared` `jsonb` (migration `00026`), nullable `spawn_points` `jsonb` (the beds they have made their spawn point, one per world — see `wool-dyes-and-beds`; migration `00029`). Leaving the tutorial deletes the row (`finishCharacterTutorial`), so the character starts afresh. `world_id` is deliberately not a FK: `deleteWorld` clears the locations in that world (`clearCharacterStateLocationsInWorld`) so a regenerated world spawns them fresh with their things. |
| `admins` | One row per admin uid; seeded from `ADMIN_UIDS` on boot, authoritative afterwards. |

Stores abstract the DB for the game server package, which defines their interfaces: `characters/ICharacterStore.ts` (`DbCharacterStore` in the app), `characters/ICharacterStateStore.ts` (`DbCharacterStateStore`, reads only — writes go through the persistence queue), `admin/IAdminStore.ts` (`DbAdminStore`), and the world / dungeon stores of `storage/IGameServerStorage.ts`, all bundled by the app's `db/DbGameServerStorage.ts`. The argument and result types the queries share with the in-memory storage live in the package's `storage/world-storage-types.ts`. A new stored operation is added to the interface, the Postgres adapter **and** `InMemoryGameServerStorage`.

## Auth, the game server password and client versions (`apps/lorahworld-server/src/`)

- `setup-client-version-middleware.ts` runs **first**: every client presents its app version (`apps/lorahworld-client/package.json`, inlined as `lib/client-version.ts`) in the handshake's `auth.client_version`; the server accepts a semver range of them — `>=MINIMUM_CLIENT_VERSION` (the code's built-in minimum, in `utils/client-version-config.ts`), or `ACCEPTED_CLIENT_VERSIONS` where a deployment sets one (blank counts as unset; an invalid range refuses to boot) — and refuses a version outside it, or none at all (`decideClientVersion`, using the `semver` package). Every socket's version is logged. **When to raise the minimum is the `client-versions` skill.** The refusal is a `connect_error` whose message reads well alone and whose `data` is a `ClientVersionRefusal`. The shared names — the handshake field, the refusal's code and schema, `readHandshakeClientVersion` — are `@lorahworld/common/ClientVersion`. Client side: `lib/GameServerHandshakeAuth.ts`'s `withClientVersion`, and `components/game-server-connect-error/` (the refusal toast: Download in the desktop app, Reload in a browser — `describeGameServerConnectError` is the pure part). The offline host never checks: its game server ships in the same build. The version is the client's release version too (see `desktop-app`).

- `setup-auth-middleware.ts` validates a SchemaVaults access token (`utils/validateAccessToken.ts`) and binds the uid to the socket (`SocketUserMap.ts`). Tokens are scoped to the API server id; with `SCHEMAVAULTS_RESOURCE_URL` set (`config.resource_url`), `main.ts` also passes that URL to the `RouteGuardFactory`'s `accepted_audiences` (`resourceUrlAudiences`), since OAuth clients that discover the server through its protected resource metadata request their tokens for the URL.
- `setup-insecure-dev-auth-middleware.ts` (`DANGEROUSLY_ALLOW_INSECURE_UID_AUTH`) trusts the raw uid from the handshake; only honored in the `development`/`test` environments (`utils/config.ts` refuses to boot otherwise). See CLAUDE.md for the local-dev setup.
- `setup-game-server-password-middleware.ts` runs **before** auth: with `GAME_SERVER_PASSWORD` set, a socket must present it (`auth.password`, or the `x-lorahworld-game-server-password` header for non-browser clients). Comparison via `utils/timingSafeCompare.ts`. The password, `accepted_client_versions` and `admin_uids` are stripped from the public config in `toPublicServerConfig`. Client side: `lib/GameServerHandshakeAuth.ts`, the `/connect` form, and the remembered-passwords store (`hooks/useRememberedGameServerPasswordsStore.ts` + pure `lib/RememberedGameServerPasswords.ts`).

The app's `utils/config.ts` is the single place env vars are read and validated; the public subset reaches clients through the `serverConfig` event (`createGameServer`'s `publicConfig`).

## The socket heartbeat

Socket.IO pings each socket every 25 s and drops one that leaves a ping unanswered for `SOCKET_PING_TIMEOUT_MS` (`utils/socket-heartbeat-config.ts`, default Socket.IO's 20 s; `main.ts` hands it to the Bun engine, and the client reads it from the handshake). A drop is handled like a `playerLeave` (`socket-handlers/session/disconnect.ts`, which logs the reason: `ping timeout` is the heartbeat), and the client's socket reconnects on its own but does not rejoin its world. So a page whose main thread is held up past the timeout loses its player, and an emptied world is torn down. Real GPUs never stall that long, but the PR screenshot bot's software-rendered pages do on the GPU-less runner (a page whose frames take seconds leaves its socket little time; player two's shader warm-up went over 3 minutes), so its workflow sets the timeout to 600 s.

## HTTP routes

Paths in `packages/lorahworld-common/src/GameServerHttpRoutes.ts`: the game server serves `/lorahworld.api-server-id` (auth audience discovery) and `/lorahworld.healthz`; the deploy webhook serves `/lorahworld.updater-healthz`; nginx answers `/lorahworld.nginx-healthz`. The client's `/connect` form probes all three (`lib/GameServerStatus.ts` + `useGameServerStatus`) to show online / updating / down / unreachable.

The game server also answers `/.well-known/oauth-protected-resource` (and its RFC 9728 §3.1 path-suffixed forms): OAuth protected resource metadata naming the auth server and `config.resource_url`, served by `@schemavaults/auth-server-sdk/oauth-protected-resource`'s route behind `oauth-protected-resource-route.ts` (the path matcher and the GET / OPTIONS dispatch). It answers 404 while `SCHEMAVAULTS_RESOURCE_URL` is unset. The client doesn't fetch it, so its path is the SDK's constant rather than one in `GameServerHttpRoutes.ts`.

## Verifying

```bash
cd packages/lorahworld-common && bun run build        # the package and the apps consume dist
cd packages/lorahworld-game-server && bun run build   # the apps consume its dist too
bun run test --filter @lorahworld/game-server         # the game loop, world manager, handlers, local server
bun run test --filter @lorahworld/server              # config, auth middlewares, db mapping, the worker URL, graceful shutdown
bun test packages/lorahworld-game-server/src/game-loop/GameTickCombat.test.ts   # single file
bun test packages/lorahworld-game-server/src/local/LocalGameServerShutdown.test.ts   # autosave + shutdown on real worlds
```

To watch a real stop: run the server (insecure dev mode), join a character, then `kill -TERM` the bun process — the log ends `Game server stopped: closed N world(s), saving M player(s) still in them.` / `Shutdown complete.`, and the character's `character_states` row holds where they stood.
