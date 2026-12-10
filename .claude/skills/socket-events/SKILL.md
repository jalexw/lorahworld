---
name: socket-events
description: Map of Lorahworld's Socket.IO protocol — where the client→server and server→client event types and Zod schemas live, how a request travels from the socket handler through WorldManager into a world worker's game loop and back out as a broadcast, and the step-by-step recipe for adding or changing a socket event. Use when the user mentions a socket event, a request/response payload, an acknowledged (ack) command, "playerJoin"/"playerMoved"-style event names, broadcasting to a room, or wiring a new client↔server message.
---

# Socket.IO events

**Do not enumerate events in prose or docs — the typed interfaces are the
source of truth.** Read them:

- `packages/lorahworld-common/src/SocketEvents/ClientToServerEvents.ts` — every client→server event, with a doc comment per event explaining semantics, admin gating and acknowledgements.
- `packages/lorahworld-common/src/SocketEvents/ServerToClientEvents.ts` — every server→client event.

Each payload has its own file in the same directory: `*Request.ts` for
client→server (`PlaceBlockRequest.ts`, `SetTimeRequest.ts`, …) and
`Announce*Event.ts` for server→client, each exporting the TypeScript type and
a Zod schema (`placeBlockRequestSchema`, …). A few payload types live with
their domain instead: `player/PlayerMovementEvent.ts`,
`player/PlayerStateUpdatedEvent.ts`, `Terrain/QueryTerrainRequest.ts`,
`Terrain/OnLoadTerrainEvent.ts`, `ClientControlsInput/`. The client's typed
socket is `apps/lorahworld-client/src/lib/Socket.ts`.

`SocketEvents/character-identity-pairing.ts` holds the refinement that
`character_id` / `character_name` / `character_appearance` are set together
on player-list entries.

## How a request flows

```
client emit ──▶ socket-handlers/<group>/<event>.ts (Zod safeParse, socket-level gating)
           ──▶ WorldManager (stamps uid from the socket's world association)
           ──▶ worker input message (world/world-messages.ts, TWorldInputMessage)
           ──▶ GameLoop input queues (game-loop/game-loop.ts)
           ──▶ process-inputs.ts ──▶ GameStateBuilder / GameState/simulation/*
           ──▶ post-tick-broadcast/ ──▶ TWorldBroadcastMessage ──▶ main thread
           ──▶ server.to(room).emit(...)  (world room, a per-player room, or several players' rooms)
```

Server files (`packages/lorahworld-game-server/src/` — the game server package, which the dedicated server and offline play both run; see the `game-server` skill):

| File | Role |
| --- | --- |
| `setup-connection-handlers.ts` | The builder: on each connection, attaches every handler in `socket-handlers/registry.ts` (plus `session/disconnect.ts`) to the socket. |
| `socket-handlers/registry.ts` | `SOCKET_EVENT_HANDLERS`: every client event → its handler module. Typed as `TSocketEventHandlerRegistry` (a mapped type over `ClientToServerEvents`), so a wire event with no entry, or a listener with the wrong signature, does not compile. Events deliberately left unhandled are listed in `UNHANDLED_CLIENT_EVENTS` (`SocketEventHandler.ts`). |
| `socket-handlers/<group>/<event>.ts` | One module per event, grouped `server-info/`, `session/`, `characters/`, `world-inputs/`, `chat/`, `admin/`. Each default-exports a `TSocketEventHandler<"event">`: `(context) => listener`, where the context (`SocketHandlerContext.ts`) is the server-wide dependencies plus the socket. Handlers validate with the payload's Zod schema, refuse anything that needs the DB or admin rights (the worker never touches the DB), then forward to `WorldManager`. |
| `socket-handlers/world-input.ts` | `createWorldInputHandler({ event, schema, forward })`: the parse → forward-into-the-world pipeline the fire-and-forget gameplay inputs share (`world-inputs/talkToNpc.ts` is the whole pattern in ten lines: `forward` calls `worlds.forwardInput(socket_id, "talkToNpc", request)`). |
| `socket-handlers/admin-command.ts` | `createAdminCommandHandler(spec)`: the pipeline every acknowledged admin command shares — split the ack off the arguments (`acknowledgement.ts`: Socket.IO passes it last, wherever a left-off optional argument would be), optionally require it, authenticated uid, schema, `IAdminStore.isAdmin`, run, acknowledge (or acknowledge the spec's failure reason if it throws). A command module only states `readRequest`, `schema`, its refusal / failure reasons and `run`. |
| `world/WorldManager.ts` | Socket ↔ world association; stamps the uid (`forwardInput` for every input carrying a `request` — typed by `world-manager/stamped-world-input.ts` — plus `move`, `meleeAttack`, `castSpell`, `queryTerrain`); posts inputs to the right worker; owns joins, swaps, rooms. The class only composes; the flows live in `world/world-manager/` (see the `game-server` skill). |
| `world/world-messages.ts` | The main-thread ↔ worker message unions (`TWorldInputMessage`, `TWorldBroadcastMessage`, persistence/portal/admin-result messages). |
| `world/room-names.ts` | World rooms and per-player rooms (heavy or private payloads — terrain chunks, inventory snapshots — go to the recipient's room, not the world). |
| `game-loop/game-loop.ts` | Input queues: join, leave, movement inputs in arrival order, terrain queries, and the discrete action queue (combat, block edits, inventory, admin player commands). Movement inputs are queued per player and consumed one per fixed physics step (see the `game-server` skill); discrete actions are never dropped. |
| `game-loop/process-inputs.ts` | Dispatches queued inputs to the state builder in game-loop order. |
| `game-loop/post-tick-broadcast/` | Turns the builder's logs (combat log, block edit log, inventory log, dropped item changes…) and state deltas into events, one `broadcast-<part>.ts` per part, called in order by `post-tick-broadcast.ts` there (see `game-server`). |
| `admin/*Controller.ts` | Acknowledged admin commands that need the DB run on the main thread (see the `worlds-and-admin` skill). |

Client files (`apps/lorahworld-client/src/`):

| File | Role |
| --- | --- |
| `game/GameLogicProvider.tsx` | Mounts every `game/hooks/useHandle*Event.ts` hook — one per server event family — which subscribe on the socket and write into `game/stores/*` Zustand stores. The one exception is chat: `useHandleChatMessageEvent` is mounted for the whole connection by `app/(authenticated)/game/GameServerChatWatcher.tsx`, so the lobby's chat panel fills up before the player joins a world. |
| `lib/GameServerConnection.ts` | The connection: a method per client→server request, built up in layers, one concern per file in `lib/game-server-connection/` — `GameServerConnectionCore` (the socket, `handshake-auth.ts`, `open-game-server-socket.ts`, connect, ping), `WorldActionRequests`, `InventoryRequests`, `LobbyRequests`, `SocialRequests`, `WorldAdminCommands`, `PlayerAdminCommands`. A fire-and-forget request is a `this.io.emit`; an acknowledged one is `emitAcknowledged(this.io, timeoutMs, event, ...args)` (`emit-acknowledged.ts`), whose arguments and answer are typed from the event's `ack` in `ClientToServerEvents`. |
| `game/hooks/useSendPlayerInputs.ts`, `game/controls/useCombatControls.ts`, `game/hud/inventory/*`, `game/chat/chat-commands/commands/*` | Where the client emits, through the connection's methods. |
| `app/(authenticated)/game/(dashboard)/lobby/`, `(dashboard)/characters/`, `game/welcome/`, `hooks/useWatchMyCharacters.ts`, `hooks/useGameServerPlayerList.ts`, `components/game-server-chat/` | Lobby-level events (characters — listed and created from the characters page and the first-join welcome flow —, server player list) and the lobby's chat panel, which shares `game/chat/submit-chat-input.ts` with the in-game overlay. |

## Conventions

- **Movement vs. actions.** `playerMove` carries one `ClientControlsInput` per fixed physics step (the client emits exactly one per 1/60 s and predicts it at once; the server runs each in turn, holding the last one when none is queued and dropping the oldest of a late burst); anything that must not be dropped (attack, cast, place, break, inventory ops) is its own event queued into the action queue.
- **Admin commands acknowledge.** `setTime`, `setWeather`, `setMobSpawning`, `setInventoryOnDeath`, `setBuilding`, `setPvp`, `queryWorlds`, `createWorld`, `deleteWorld`, `swapWorld`, `healPlayer`, `giveItem`, `grantSkillExperience`, `grantLoadout`, `setGodMode`, `sendServerAnnouncement` take an `ack` callback returning `{ ok, reason? , ... }` so the chat prints the server's real outcome (including refusals for non-admins). Commands whose effect lives inside a world worker (`healPlayer`, `giveItem`, `grantSkillExperience`, `grantLoadout`, `setGodMode`) go through a request-id round trip: `adminPlayerCommand` input → `onAdminPlayerCommandResults` tick hook → `adminPlayerCommandResults` worker message → `WorldHandle` settles the promise. A request anyone may send can acknowledge too: `sendPrivateMessage` answers whom the whisper reached or why it was refused (see the `social` skill).
- **Unicast where payloads are heavy or private.** Set `to_uid` on the broadcast message (`terrainLoaded`, `inventoryUpdated`, terrain query answers).
- **Bodies in the world go to those in range.** `playerMoved`, `playerStateUpdated` and `mobStateUpdated` go only to the players who have that player or mob in range (the `game-server` skill's `interest/`): the broadcaster takes an audience (`TBroadcastAudience`), the message carries `to_uids` for several players, and `WorldHandle` emits it once to all their rooms (`server.to([...rooms])`; the transport's `to` takes a list, a socket in several of the rooms hears it once). When something leaves a player's range they get `entitiesOutOfRange` and the client forgets those players' movement and those mobs (`game/world-session/forget-out-of-range.ts`) — what a player looks like and wears is kept. `playerStateUpdated` is sent when the state changes, not every tick, so a client counting down to a tick reads the time from `timeSync` (`useLatestServerTick`), not from the last state's `server_tick`. A new event about something with a place in the world should be routed the same way. A main-thread event for particular users rather than a room (a whisper) is emitted to each of their sockets, found by `socket.data.uid` (`deliverPrivateMessage`).
- **Lists the client keeps on screen are pushed, not polled.** The server player list goes out to every socket again shortly after any change (`ServerPlayerListBroadcaster`, see `social`).
- **Bulk goes binary, as Buffers.** `terrainLoaded` travels packed (`Terrain/packed-terrain-payload/`): its bulk in typed arrays, which the worker transfers to the main thread and Socket.IO sends as binary attachments — JSON-encoding thousands of blocks on the main thread stalled every world's sockets. The server's engine (`@socket.io/bun-engine`) only sends Node Buffers as binary: anything else is stringified into a text frame and the browser drops the connection with a parse error, so the dedicated server's world runtime hands the package a `socketBinary` wrapper (`asSocketBinary` in the app's `world/socket-binary.ts`) that `WorldHandle` applies to every packed section right before emitting (the package's `world/socket-binary.ts`). Offline play's in-memory transport needs none: its packets are structured-cloned, typed arrays intact. `mapEdited` (a map editor's prefab or terrain brush stroke, see `map-editor`) rides the same packed payload (`AnnounceMapEditedEvent.ts`, `packedMapEditedEventForSocket`). A browser receives each attachment as an ArrayBuffer (Node's client, a Buffer), so read them through `binary-views.ts`.
- **Anything needing Postgres is decided on the main thread** before the input is forwarded (portal destination existence, character ownership, admin status).

## Adding a client→server event

1. Create `SocketEvents/<Name>Request.ts` with the type and a Zod schema; export it from `SocketEvents/index.ts`. **Never name an event `use<Capital>…`** (`useBed`): the game server also runs in the client's Web Worker for offline play, and in dev Next's React Fast Refresh takes a call like `worlds.useBed(…)` for a hook and rewraps the function making it — the input silently never reaches the world. `socket-handlers/registry-names.test.ts` refuses such names.
2. Add the signature to `ClientToServerEvents.ts` with a doc comment (semantics, gating, ack shape).
3. If it reaches a world: add a `kind` to `TWorldInputMessage` in `world/world-messages.ts` (one carrying the client's payload as `request` is forwarded by `WorldManager.forwardInput` with no new method), a queue entry in `game-loop/game-loop.ts`, a `case` in `process-inputs.ts`, and the resolving function in `packages/lorahworld-common/src/GameState/simulation/` (see the existing `apply-*.ts` files) wired through a one-line builder method.
4. Write the handler module under `socket-handlers/<group>/` (parse, gate, forward — use `createWorldInputHandler` for a plain world input, `createAdminCommandHandler` for an acknowledged admin command) and add it to `socket-handlers/registry.ts`; the registry's type will not compile until you do.
5. Give `GameServerConnection` a method for it in the layer of its concern (`lib/game-server-connection/`: a `this.io.emit` line, or `emitAcknowledged` for an acknowledged request), and call that from the client (usually a `game/controls/*` or HUD hook).
6. Tests: a `GameTick*.test.ts` in `packages/lorahworld-game-server/src/game-loop/` for the loop behaviour, `setup-connection-handlers.test.ts` for socket gating (it drives the real registry through fake sockets), and a common-package test for the simulation function.
7. A brand-new event is additive (older clients never send it), but changing an existing request — a field removed, renamed, retyped or made required — strands older clients: raise the server's minimum client version with it (the `client-versions` skill).

## Adding a server→client event

1. Create `SocketEvents/Announce<Name>Event.ts` (type + schema), export it, add it to `ServerToClientEvents.ts`.
2. Add a variant to `TWorldBroadcastMessage` in `world/world-messages.ts` (the relay is an exhaustive switch — the compiler will point at it), and emit it from the post-tick broadcast — a handler in a log's table, or a `broadcast-<part>.ts` of its own called from the orchestrator, in `game-loop/post-tick-broadcast/` — or from the main thread for lobby/admin events, choosing world room vs. per-player room.
3. Handle it on the client in a `game/hooks/useHandle*Event.ts` hook mounted by `GameLogicProvider`, writing to a store; frame-loop consumers read stores through ref subscriptions rather than React re-renders.
4. A new event older clients can do without is additive (Socket.IO drops events nothing listens for). Changing an existing event's payload — or sending ids from a registry entry older clients do not have — strands them: raise the server's minimum client version with it (the `client-versions` skill).

(`questLog` — a player's quest log, whole, to them alone — is a recent
example end to end: `AnnounceQuestLogEvent.ts`, `broadcast-quests.ts`,
`useHandleQuestEvents.ts`; see `villages-and-quests`.)

After editing the common package, rebuild it (`cd packages/lorahworld-common && bun run build`) before typechecking the apps.
