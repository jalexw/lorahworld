---
name: game-server
description: How the Lorahworld game server is put together — world workers and WorldManager, the tick-based authoritative game loop (input queues, simulate, post-tick broadcast, tick hooks), per-player rooms, the serialized world persistence queue, the Postgres tables and query modules, socket auth / insecure-dev auth / the game server password middleware, server config env vars, and the HTTP healthcheck routes. Use when the user mentions the game loop, ticks, a world worker, WorldManager, WorldHandle, persistence, the database schema or a table, migrations, auth middleware, the server password, config/env vars, or healthchecks.
---

# Game server (`apps/lorahworld-server/src/`)

## Process layout

```
main thread: lorahworld-server.ts ── Socket.IO + Postgres + WorldManager
   ├─ setup-game-server-password-middleware.ts   (runs first)
   ├─ setup-auth-middleware.ts / setup-insecure-dev-auth-middleware.ts
   ├─ setup-connection-handlers.ts               (attaches socket-handlers/registry.ts: one module per event)
   └─ world/WorldManager.ts ──▶ world/WorldHandle.ts ──▶ world/world.worker.ts (one per world)
                                                        └─ game-loop/GameLoop (ticks)
```

- `main.ts` boots: runs migrations, ensures the default world row exists (`WORLD_ID` env, default `lorahworld`; `DEFAULT_WORLD_ID` may name a test world — see the `terrain` skill) and, while `TUTORIAL_WORLD` is enabled, the tutorial world's (see `tutorial`), seeds admins from `ADMIN_UIDS`, drops the dungeon worlds left from the last run (`dungeons/DungeonController.ts`, see `dungeons`), starts the server.
- `world/WorldManager.ts` owns socket ↔ world associations, joins (loading the character and its persisted state from Postgres and forwarding both into the worker — a character new to the server goes into the tutorial world instead, see the `tutorial` skill), leaves, pending world swaps, closing worlds, and relaying worker broadcasts to rooms (`world/room-names.ts`: a world room plus a per-player room for heavy/private payloads).
- `world/WorldHandle.ts` wraps one worker: posts `TMainToWorkerMessage`s, receives `TWorkerToMainMessage`s (`world/world-messages.ts`), settles admin-command promises (with `ADMIN_PLAYER_COMMAND_TIMEOUT_MS`), and awaits queued persistence on shutdown.
- `world/world-runtime.ts` creates the worker and loads the world's persisted terrain + blocks into its init message. **Workers never touch the database**: anything needing Postgres (character ownership, admin checks, portal destination existence, world existence) is resolved on the main thread first.

## Game loop (`game-loop/`)

Default 40 ticks/sec. Per tick (`game-tick.ts`): process inputs → simulate → broadcast, plus chunk-border detection for streaming.

| File | Role |
| --- | --- |
| `game-loop.ts` | The loop and its input queues (join, leave, every movement input in arrival order, terrain queries, discrete action queue), and the `TerrainQueryQueue` of chunks those queries still owe, answered a budget's worth per tick (see `terrain`). |
| `process-inputs.ts` | Dispatches inputs to the shared `GameStateBuilder` (`packages/lorahworld-common/src/GameState/game-state-builder.ts`); movement inputs are queued per player (`queuePlayerInputs`) for the simulation to consume one per fixed physics step (`GameState/simulation/player-input-queue.ts`: a small jitter buffer that holds the last input when empty and trims a late burst from the front, so the acknowledged `last_input_sequence` always names the state the client predicted for it); leaving players' inputs are filtered, except admin player commands, which are always answered. |
| `simulate/simulate.ts` | Physics + combat + mobs + projectiles + weather + farming growth + structure garrisons + dungeons (the roster, the exit rift, overworld rifts) + dropped items + portal contact detection, all in the shared builder / `GameState/simulation/*`. |
| `post-tick-broadcast.ts` | Turns state and the drained logs into socket events, and hands terrain to `stream-terrain.ts`: chunks streamed (unicast) to players who joined or crossed a chunk border, and terrain queries answered within the tick's budget (`terrain-queries/`). One `TerrainMap` per tick so a chunk is generated (and persisted) once. |
| `broadcast-terrain-data.ts`, `chunk-payload.ts`, `load-user-chunk.ts`, `gather-players-who-changed-chunks.ts` | Chunk streaming helpers. Payloads are packed in the worker and wrapped as Buffers on the main thread before emitting (`world/socket-binary.ts`; see `socket-events`). |
| `IGameTickHooks.ts` | Hooks the worker wires: `onChunkTerrainGenerated`, `onBlockEditsApplied` (→ persistence), `onPlayerStateSnapshots` (what players who left this tick carried → persistence), `onPortalContacts` (→ swap controller), `onDungeonLog` (a dungeon's progress → `persistDungeonProgress` → the persistence queue; rifts opened / closed → `dungeonPortals` → the main thread's `DungeonController`), `onAdminPlayerCommandResults` (fired after the broadcast so effects reach clients first), plus start/finish lifecycle hooks. The loop's `onStopped(state)` receives the state it stopped on, which the worker snapshots so everyone still inside a world that is deleted or shut down is saved too. |
| `tests/NoOpGameTickStateBroadcaster.ts` | Test broadcaster; the `GameTick*.test.ts` files run real ticks in-process. |

Game logic itself lives in the common package so the client can predict with the same physics; see the `socket-events` skill for the input → simulation → broadcast wiring recipe.

Every loop runs with a profiler (`IGameLoopProfiler`, the worker's `WorldLoopProfiler`): the scheduler brackets each tick, the pipeline's phases and the shared simulation / terrain code report spans into it, and it posts a `perfReport` to the main thread once a window and warns about over-budget ticks. See the `server-performance` skill.

## Persistence

All of a world's terrain/block writes — and the state of players leaving it — go through `terrain/WorldPersistenceQueue.ts`: one serial queue per world, applied in game-loop order (so a break of a freshly generated tree block can never be overtaken by the chunk's INSERT and resurrect on reboot). Each chunk's terrain + generated blocks are one transaction; failed writes retry with backoff (writes are idempotent) before being dropped with an error. Chunks are deterministic from the world id + generator, so a chunk is only ever generated once.

**Player state across leave and join.** When a player leaves, the builder snapshots what they carried (inventory, stats, worn equipment, skill tree progress, and — if alive — vitals and position; shared shape and pure helpers in the `inventory-and-items` skill, "Persistence across leave and join"); the tick hands the snapshots to `onPlayerStateSnapshots`, the worker posts a `persistPlayerStates` message, and the handle queues one `saveCharacterState` upsert per snapshot (keyed by character id, `character_states` table). On shutdown the worker snapshots everyone still in the state before acking `stopped`, so the writes flush with the world (`WorldHandle.close()` resolves after that flush — a deletion saves the kicked players before their world's rows go). On join, `WorldManager.join` loads the row through `characters/ICharacterStateStore.ts` and sends it as `WorldJoinRequest.persisted_state`. Because a leave is only processed on the world's next tick and the write lands later still, the manager first awaits the departed player's save (`WorldHandle.awaitPlayerStateSaved`, bookkeeping in `world/PendingPlayerStateSaves.ts`, capped by `PLAYER_STATE_SAVE_TIMEOUT_MS`): a world swap is exactly a leave followed by an immediate rejoin, and without the wait it would load the row from before the save. A row that fails to load or validate (say an item type that no longer exists) is logged and the join proceeds fresh rather than locking the character out.

## Database (`db/`)

Postgres via `@schemavaults/dbh` (Kysely). Migrations in `db/migrations/` (compiled by `build:migrations`; they import `sql` via the `@/sql` alias) — use the `database-migrations` skill for authoring them. Table typings in `db/tables/`, queries one-per-file under `db/queries/<table>/`.

| Table | Contents |
| --- | --- |
| `worlds` | id, name, terrain generator the world was created with, `time_epoch_ms` (creation time; never rewritten), last manual time override (`time_override_*`), `mob_spawning` (`standard` \| `peaceful` \| `no-mobs`), `mob_despawning` (`distant` \| `never`), `inventory_on_death` (`keep_all` \| `drop_all` \| `keep_equipment`, what a killed player's pockets do), `ground_friction` / `air_friction` (per-second movement friction, see the `worlds-and-admin` skill), `dungeon_portals` (`enabled` \| `disabled`, migration `00020`). |
| `world_dungeons` | What makes a world a dungeon (PK `world_id` → `worlds.id` ON DELETE CASCADE, migration `00021`): `dungeon_type_id`, `return_world_id` / `return_position` (where the exit rift leads), `slain_spawn_ids` `jsonb`, `cleared_at`. Written by `createDungeonWorld` and, through the persistence queue, `saveWorldDungeonProgress`; see `dungeons`. |
| `world_terrain` | One row per terrain definition keyed `(world_id, chunk_x, chunk_y)`, definition as `jsonb`. |
| `world_blocks` | One row per occupied voxel cell, PK `(world_id, x, y, z)` + denormalized chunk coords; `placed_by_uid` null for generated blocks; `portal_destination` (nullable, deliberately not a FK); `growth_stage` (nullable, a crop's or bee hive's stage — migration `00019`, see `farming`); `facing` (nullable text, an orientable block's side — stairs, chests) and `contents` (nullable `jsonb`, a chest's slots) — migration `00022`. Every write and the load go through `db/queries/world-blocks/world-block-row-mapping.ts` (`worldBlockRowColumns` / `worldBlockFromRow`: a stray value on the wrong type is dropped, an unknown facing or contents failing the item schema are dropped with a warning — an empty chest — rather than taking the world down). Upsert on place and on a `blockUpdated` (a growing block's stage, a chest's contents after a `chestTransfer`), delete on break. |
| `characters` | Playable characters: `owner_uid`, globally unique `name`, `appearance` `jsonb`, `tutorial` (`pending` \| `completed` \| `skipped`, migration `00025` — see the `tutorial` skill). |
| `character_states` | What a character carries between visits, one row per character that has left a world (PK `character_id` → `characters.id` ON DELETE CASCADE): `inventory` and `stats` `jsonb`, nullable `equipment` `jsonb` (what they wear; null on rows saved before equipment existed, which are granted the starter outfit on their next join), nullable `skills` `jsonb` (skill tree experience and ranks, see `skill-trees`; null until a character first trains), nullable `health` / `mana` / `world_id` / `position` (null when they left dead), nullable `tutorial` `jsonb` (their place in the tutorial when they left it partway; migration `00025`). Leaving the tutorial deletes the row (`finishCharacterTutorial`), so the character starts afresh. `world_id` is deliberately not a FK: `deleteWorld` clears the locations in that world (`clearCharacterStateLocationsInWorld`) so a regenerated world spawns them fresh with their things. |
| `admins` | One row per admin uid; seeded from `ADMIN_UIDS` on boot, authoritative afterwards. |

Stores abstract the DB for the rest of the server: `characters/ICharacterStore.ts` (`DbCharacterStore`), `characters/ICharacterStateStore.ts` (`DbCharacterStateStore`, reads only — writes go through the persistence queue), `admin/IAdminStore.ts` (`DbAdminStore`).

## Auth and the game server password

- `setup-auth-middleware.ts` validates a SchemaVaults access token (`utils/validateAccessToken.ts`) and binds the uid to the socket (`SocketUserMap.ts`). Tokens are scoped to the API server id; with `SCHEMAVAULTS_RESOURCE_URL` set (`config.resource_url`), `main.ts` also passes that URL to the `RouteGuardFactory`'s `accepted_audiences` (`resourceUrlAudiences`), since OAuth clients that discover the server through its protected resource metadata request their tokens for the URL.
- `setup-insecure-dev-auth-middleware.ts` (`DANGEROUSLY_ALLOW_INSECURE_UID_AUTH`) trusts the raw uid from the handshake; only honored in the `development`/`test` environments (`utils/config.ts` refuses to boot otherwise). See CLAUDE.md for the local-dev setup.
- `setup-game-server-password-middleware.ts` runs **before** auth: with `GAME_SERVER_PASSWORD` set, a socket must present it (`auth.password`, or the `x-lorahworld-game-server-password` header for non-browser clients). Comparison via `utils/timingSafeCompare.ts`. The password and `admin_uids` are stripped from the public config in `toPublicServerConfig`. Client side: `lib/GameServerHandshakeAuth.ts`, the `/connect` form, and the remembered-passwords store (`hooks/useRememberedGameServerPasswordsStore.ts` + pure `lib/RememberedGameServerPasswords.ts`).

`utils/config.ts` is the single place env vars are read and validated; the public subset reaches clients through the `serverConfig` event.

## The socket heartbeat

Socket.IO pings each socket every 25 s and drops one that leaves a ping unanswered for `SOCKET_PING_TIMEOUT_MS` (`utils/socket-heartbeat-config.ts`, default Socket.IO's 20 s; `main.ts` hands it to the Bun engine, and the client reads it from the handshake). A drop is handled like a `playerLeave` (`socket-handlers/session/disconnect.ts`, which logs the reason: `ping timeout` is the heartbeat), and the client's socket reconnects on its own but does not rejoin its world. So a page whose main thread is held up past the timeout loses its player, and an emptied world is torn down. Real GPUs never stall that long, but the PR screenshot bot's software-rendered pages do on the GPU-less runner (a page whose frames take seconds leaves its socket little time; player two's shader warm-up went over 3 minutes), so its workflow sets the timeout to 600 s.

## HTTP routes

Paths in `packages/lorahworld-common/src/GameServerHttpRoutes.ts`: the game server serves `/lorahworld.api-server-id` (auth audience discovery) and `/lorahworld.healthz`; the deploy webhook serves `/lorahworld.updater-healthz`; nginx answers `/lorahworld.nginx-healthz`. The client's `/connect` form probes all three (`lib/GameServerStatus.ts` + `useGameServerStatus`) to show online / updating / down / unreachable.

The game server also answers `/.well-known/oauth-protected-resource` (and its RFC 9728 §3.1 path-suffixed forms): OAuth protected resource metadata naming the auth server and `config.resource_url`, served by `@schemavaults/auth-server-sdk/oauth-protected-resource`'s route behind `oauth-protected-resource-route.ts` (the path matcher and the GET / OPTIONS dispatch). It answers 404 while `SCHEMAVAULTS_RESOURCE_URL` is unset. The client doesn't fetch it, so its path is the SDK's constant rather than one in `GameServerHttpRoutes.ts`.

## Verifying

```bash
cd packages/lorahworld-common && bun run build   # apps consume dist
bun run test --filter apps/lorahworld-server
bun test apps/lorahworld-server/src/game-loop/GameTickCombat.test.ts   # single file
```
