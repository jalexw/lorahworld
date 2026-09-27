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
client emit ──▶ setup-connection-handlers.ts (Zod safeParse, socket-level gating)
           ──▶ WorldManager (stamps uid from the socket's world association)
           ──▶ worker input message (world/world-messages.ts, TWorldInputMessage)
           ──▶ GameLoop input queues (game-loop/game-loop.ts)
           ──▶ process-inputs.ts ──▶ GameStateBuilder / GameState/simulation/*
           ──▶ post-tick-broadcast.ts ──▶ TWorldBroadcastMessage ──▶ main thread
           ──▶ server.to(room).emit(...)  (world room, or a per-player room)
```

Server files (`apps/lorahworld-server/src/`):

| File | Role |
| --- | --- |
| `setup-connection-handlers.ts` | One `socket.on` per client event. Validates with the payload's Zod schema, refuses anything that needs the DB or admin rights here (the worker never touches the DB), then forwards to `WorldManager`. |
| `world/WorldManager.ts` | Socket ↔ world association; stamps the uid; posts inputs to the right worker; owns joins, swaps, rooms. |
| `world/world-messages.ts` | The main-thread ↔ worker message unions (`TWorldInputMessage`, `TWorldBroadcastMessage`, persistence/portal/admin-result messages). |
| `world/room-names.ts` | World rooms and per-player rooms (heavy or private payloads — terrain chunks, inventory snapshots — go to the recipient's room, not the world). |
| `game-loop/game-loop.ts` | Input queues: join, leave, movement inputs in arrival order, terrain queries, and the discrete action queue (combat, block edits, inventory, admin player commands). Movement inputs are queued per player and consumed one per fixed physics step (see the `game-server` skill); discrete actions are never dropped. |
| `game-loop/process-inputs.ts` | Dispatches queued inputs to the state builder in game-loop order. |
| `game-loop/post-tick-broadcast.ts` | Turns the builder's logs (combat log, block edit log, inventory log, dropped item changes) and state deltas into events. |
| `admin/*Controller.ts` | Acknowledged admin commands that need the DB run on the main thread (see the `worlds-and-admin` skill). |

Client files (`apps/lorahworld-client/src/`):

| File | Role |
| --- | --- |
| `game/GameLogicProvider.tsx` | Mounts every `game/hooks/useHandle*Event.ts` hook — one per server event family — which subscribe on the socket and write into `game/stores/*` Zustand stores. The one exception is chat: `useHandleChatMessageEvent` is mounted for the whole connection by `app/(authenticated)/game/GameServerChatWatcher.tsx`, so the lobby's chat panel fills up before the player joins a world. |
| `game/hooks/useSendPlayerInputs.ts`, `game/controls/useCombatControls.ts`, `game/hud/inventory/*`, `game/chat/chat-commands.ts` | Where the client emits. |
| `app/(authenticated)/game/(dashboard)/lobby/`, `hooks/useWatchMyCharacters.ts`, `hooks/useGameServerPlayerList.ts`, `components/game-server-chat/` | Lobby-level events (characters, server player list) and the lobby's chat panel, which shares `game/chat/submit-chat-input.ts` with the in-game overlay. |

## Conventions

- **Movement vs. actions.** `playerMove` carries one `ClientControlsInput` per fixed physics step (the client emits exactly one per 1/60 s and predicts it at once; the server runs each in turn, holding the last one when none is queued and dropping the oldest of a late burst); anything that must not be dropped (attack, cast, place, break, inventory ops) is its own event queued into the action queue.
- **Admin commands acknowledge.** `setTime`, `setWeather`, `setMobSpawning`, `queryWorlds`, `deleteWorld`, `swapWorld`, `healPlayer`, `giveItem` take an `ack` callback returning `{ ok, reason? , ... }` so the chat prints the server's real outcome (including refusals for non-admins). Commands whose effect lives inside a world worker (`healPlayer`, `giveItem`) go through a request-id round trip: `adminPlayerCommand` input → `onAdminPlayerCommandResults` tick hook → `adminPlayerCommandResults` worker message → `WorldHandle` settles the promise.
- **Unicast where payloads are heavy or private.** Set `to_uid` on the broadcast message (`terrainLoaded`, `inventoryUpdated`, terrain query answers).
- **Anything needing Postgres is decided on the main thread** before the input is forwarded (portal destination existence, character ownership, admin status).

## Adding a client→server event

1. Create `SocketEvents/<Name>Request.ts` with the type and a Zod schema; export it from `SocketEvents/index.ts`.
2. Add the signature to `ClientToServerEvents.ts` with a doc comment (semantics, gating, ack shape).
3. If it reaches a world: add a `kind` to `TWorldInputMessage` in `world/world-messages.ts`, a queue/forwarder in `WorldManager` + `WorldHandle`, a queue entry in `game-loop/game-loop.ts`, a `case` in `process-inputs.ts`, and the resolving function in `packages/lorahworld-common/src/GameState/simulation/` (see the existing `apply-*.ts` files) wired through a one-line builder method.
4. Register the `socket.on` handler in `setup-connection-handlers.ts` (parse, gate, forward).
5. Emit from the client (usually a `game/controls/*` or HUD hook) through the typed socket.
6. Tests: a `GameTick*.test.ts` in `apps/lorahworld-server/src/game-loop/` for the loop behaviour, `setup-connection-handlers.test.ts` for socket gating, and a common-package test for the simulation function.

## Adding a server→client event

1. Create `SocketEvents/Announce<Name>Event.ts` (type + schema), export it, add it to `ServerToClientEvents.ts`.
2. Add a variant to `TWorldBroadcastMessage` in `world/world-messages.ts` (the relay is an exhaustive switch — the compiler will point at it), and emit it from `post-tick-broadcast.ts` (or the main thread for lobby/admin events), choosing world room vs. per-player room.
3. Handle it on the client in a `game/hooks/useHandle*Event.ts` hook mounted by `GameLogicProvider`, writing to a store; frame-loop consumers read stores through ref subscriptions rather than React re-renders.

After editing the common package, rebuild it (`cd packages/lorahworld-common && bun run build`) before typechecking the apps.
