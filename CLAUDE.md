# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Lorahworld is a 3D multiplayer fantasy RPG built with a Bun/Turborepo monorepo architecture. The game features real-time multiplayer via Socket.IO with a tick-based authoritative server.

## Commands

```bash
# Install dependencies
bun install

# Development (runs both client and server)
bun run dev

# Build all packages
bun run build

# Typechecks all packages
bun run typecheck

# Run all tests
bun run test

# Run tests for a specific workspace
bun run test --filter apps/lorahworld-server
bun run test --filter apps/lorahworld-client
bun run test --filter packages/lorahworld-common

# Run a single test file
bun test path/to/file.test.ts
```

### Local dev without the auth server

Normal gameplay authenticates sockets with a SchemaVaults access token, which
local dev can't mint. To play locally, enable the opt-in insecure dev mode:

1. Set `DANGEROUSLY_ALLOW_INSECURE_UID_AUTH="true"` in both
   `apps/lorahworld-server/.env` (with `SCHEMAVAULTS_APP_ENVIRONMENT="development"`)
   and `apps/lorahworld-client/.env` (with
   `DEFAULT_GAME_SERVER_URL="http://localhost:4269"`) — see the `.env.example`
   files. Alternatively `./dev.sh` (docker compose `development` profile) has
   the flag pre-set.
2. Start Postgres (`docker compose --profile db up -d`) and run `bun run dev`.
3. Open `http://localhost:4268/connect`, generate/enter a Player UID (any
   UUID), and connect — the uid is sent raw in the Socket.IO handshake and the
   server trusts it without token validation. Then create or select a
   character in the lobby to join the game.

The server only honors the flag in the `development` and `test` environments
and refuses to boot with it in staging/production (or with
`NODE_ENV=production` in the `development` environment — compiled test
deployments may use it). Two clients sharing a UID are the same player as far
as the server is concerned.

## Architecture

### Monorepo Structure
- **apps/lorahworld-client**: Next.js 15 + React 19 + React Three Fiber client (port 4268)
- **apps/lorahworld-server**: Bun + Socket.IO authoritative game server (port 4269)
- **apps/lorahworld-deploy-webhook**: Zero-dependency Bun sidecar on the production VM (port 4270, loopback) running as a dedicated `lorahworld-updater` user; GitHub Actions POSTs to it with a shared secret on push to main and it stops the lorahworld-server systemd service, resets the checkout to origin/main (via scoped sudo git-as-`lorahworld` commands), and starts the service again, which rebuilds the images (sudoers grants installed by prod-setup.sh)
- **apps/lorahworld-pr-screenshot-bot**: Playwright-based bot behind the `pr-screenshots.yml` workflow; boots the stack in insecure dev mode on PR builds, screenshots the game lobby, spawn area, a two-player multiplayer scene (a second browser context joins as its own player, and player one's camera is aimed at them via the `window.__lorahworldDebug` handle the client exposes in insecure-dev/debug builds), and the character editor, pushes the PNGs to the `pr-screenshots` branch (together with a copy of the client's `vercel.json`, whose `git.deploymentEnabled` map keeps Vercel from trying to build the code-less screenshots branch), and upserts a single PR comment embedding them
- **packages/lorahworld-common**: Shared types, schemas, and game logic

### Server Game Loop (`apps/lorahworld-server/src/game-loop/`)
The server runs a tick-based authoritative game loop (default 40 ticks/sec):
1. `game-loop.ts` - Main loop orchestration, manages input queues (join, leave, player inputs, terrain queries)
2. `game-tick.ts` - Single tick execution: process inputs → simulate → broadcast (also detects players crossing chunk borders)
3. `process-inputs.ts` - Handles player join/leave/movement inputs
4. `simulate/` - Physics and game state simulation (terrain-aware ground heights)
5. `post-tick-broadcast.ts` - Sends state updates to clients via Socket.IO; streams terrain chunks (with their blocks) to players that joined or roamed into a new chunk, and answers client terrain queries — chunk payloads are heavy, so each goes to its recipient's per-player room (`world/room-names.ts`) rather than the whole world, and all of one tick's payloads share a single TerrainMap so a chunk is generated (and persisted) once per tick

### Database (`apps/lorahworld-server/src/db/`)
Postgres via `@schemavaults/dbh` (Kysely). Migrations live in `db/migrations/`
(compiled with `build:migrations`; migrations import `sql` via the `@/sql`
alias). Tables:
- `worlds` - world id/name, the terrain generator the world was created with, the world's `time_epoch_ms` (which doubles as its creation time — the clock starts at creation and is never rewritten), the last manual time override (`time_override_*`, see World time & admins), and the world's `mob_spawning` setting (`standard` | `peaceful`; peaceful worlds never spawn mobs — the setting rides the world row into the worker's game state, where `spawn-mobs.ts` gates on it)
- `world_terrain` - one row per terrain definition (flat tile, ramp, or cliff face), keyed by `(world_id, chunk_x, chunk_y)`; the full definition document is stored as `jsonb`
- `world_blocks` - one row per occupied voxel block cell, PK `(world_id, x, y, z)` with denormalized `(chunk_x, chunk_y)`; written by chunk generation (trees, `placed_by_uid` null) and by player builds (upsert on place, delete on break); `portal_destination` (nullable, deliberately not a foreign key) names the world a PORTAL block leads to
- `characters` - playable characters; each user (`owner_uid`) may own many, each with a globally unique `name` and its own `appearance` configuration (`jsonb`)
- `admins` - one row per uid allowed to run privileged commands; seeded from the `ADMIN_UIDS` env var on boot but authoritative afterwards

On startup the server ensures its world row exists (`WORLD_ID` env, default
"lorahworld"), loads all persisted terrain and blocks into the game state, and
then persists newly generated chunks and player block edits in the background
as players roam and build. All of a world's writes go through one serial
queue (`terrain/WorldPersistenceQueue.ts`), applied in game-loop order — a
break of a freshly generated tree block can never have its DELETE overtaken
by the chunk's INSERT, which would resurrect the block on the next boot.
Each chunk's terrain + generated blocks are saved in one transaction, and a
failed write is retried with backoff (writes are idempotent) before being
dropped with an error. The world id seeds deterministic terrain generation,
so a chunk only ever needs to be generated once. Each world runs the terrain
generator stored on its `worlds` row (falling back to
`config.default_terrain_generator`), so existing worlds keep their original
generator when the default changes.

### Client Architecture (`apps/lorahworld-client/src/`)
- `app/` - Next.js App Router pages
- `game/` - Three.js game rendering (Canvas, Scene, Camera, HUD)
- `contexts/` - React contexts for game state (connection, player, time sync, physics)
- `stores/` - Zustand stores for client-side state
- `hooks/` - Custom React hooks
- `lib/` - Types, utility functions and helpers used across the entire client

### Remote players (`game/world/MultiPlayerRenderer.tsx`)
Every *other* player in the controlled player's world renders through the
same character controller hooks the controlled player uses — position
extrapolated from the latest `playerMoved` broadcast, model turned toward
its velocity, movement animation picked from velocity + broadcast crouch
state — just without a physics engine to predict ahead with. Each remote
player carries a billboard health bar above their head (the shared
`BillboardHealthBar`, also used by mobs), fed by the per-tick
`playerStateUpdated` broadcasts — which carry each player's own
`max_health`, since the Stamina stat scales it per player; the
controlled player reads their own health off the HUD instead. Appearances
ride on `playerJoinedWorld` for players who join while this client is
connected, and on the world-scoped `worldPlayerList` event (broadcast on
every join/leave, carrying `character_appearance` per entry) for players
already in the world when this client joined late.
`useHandleWorldPlayerListEvent` seeds the name/appearance stores from that
list and prunes movement/state entries for players no longer in it, and
`playerLeft` clears a departing player's entries — dropping a movement entry
is what despawns the model.

### Character animations
Clips are hand-authored keyframe configs in
`game/character/CharacterAnimations/clips/` (`idle`, `walking`, `running`,
`jumping`, the crouch pair `crouching` / `crouch_walking`, plus the one-shot
`attacking` and `casting` combat clips),
registered in `CharacterAnimationClipLoaders.ts` (which also types
`CharacterAnimationClipId`) and turned into Three.js `AnimationClip`s by
`CharacterClipFactory`. Keyframe transforms target the named rig groups from
`CharacterModel/CharacterBodyPartEnum.ts`. Registering a clip is enough for it
to appear in the character editor's preview animation selector; a `loop: false`
clip additionally gets a "Play again" button next to the selector (the editor's
preview animation context carries a playback counter that both selecting and
replaying bump, so a one-shot clip that already clamped can be restarted
without re-selecting it).

`getDesiredMovementAnimation.ts` picks the clip from a player's velocity and
crouch state — airborne → `jumping`, crouching → `crouching` /
`crouch_walking` by whether they are moving at all, otherwise idle / walking /
running by horizontal speed, with hysteresis around the walk↔run boundary —
and `hooks/useCharacterAnimationsController.ts` crossfades to it every frame
(following the locally predicted velocity for the controlled player). One-shot
combat actions (`loop: false` clips, which `clampWhenFinished` at their final
pose) briefly override the movement pick: `useCombatControls` records the
action in `useLocalPlayerCombatStore` and the controller plays it until its
duration elapses, then fades back to the movement clip.

### Camera views
`lib/CameraPosition.ts` places the camera for the controlled character from
the mouse-look orientation (`useCameraOrientationStore`: one shared yaw, a
pitch per view mode) and the tuning in `lib/CameraSettings.ts`. Both modes are
*aiming* views — the HUD crosshair sits at screen centre and left click fires
along the camera's yaw/pitch, so screen centre has to be what the player is
aiming at:

- `first_person` puts the camera at the character's eyes, looking along the
  orientation, and hides the character model.
- `third_person` is a follow-behind aiming camera that can also be an
  over-the-shoulder one: it hangs behind the character, optionally shifted
  sideways off the aim line — how far back, from what height, and how far
  out to which side are all player settings (the game menu's "Camera
  Settings" section, sliders bounded by `THIRD_PERSON_DISTANCE_RANGE` /
  `THIRD_PERSON_HEIGHT_RANGE` / `THIRD_PERSON_SHOULDER_OFFSET_RANGE` and
  persisted in `stores/useCameraSettingsStore.ts`; the shoulder offset is
  *signed* — positive puts the camera over the right shoulder, negative over
  the left, zero directly behind) — and it looks *down the character's
  aim ray* rather than at the character. That ray starts at
  `THIRD_PERSON_AIM_HEIGHT` — deliberately `SPELL_CAST_HEIGHT`, so the ray is
  the exact line a cast projectile flies along, regardless of where the camera
  settings put the camera — and the camera converges on the point
  `THIRD_PERSON_AIM_CONVERGENCE_DISTANCE` along it. The crosshair therefore
  marks what the player will hit, well ahead of them, not their own back.
  The defaults are a centred follow-cam (zero shoulder offset — camera,
  character and aim ray share one vertical plane) hung nine units back and
  five up: the boom rides well above the aim ray's origin, so the sight line
  passes over the character's head and they stand low in the frame, directly
  under the crosshair. A non-zero offset moves them to one side of it
  instead (the tests pin that ±1.25 clears the widest body build at the
  tallest height scale).

Body-anchored camera heights (the first-person eye level and crouch drop, the
third-person aim ray's origin) are scale-1 constants multiplied by the
controlled character's appearance height scale (see Character height & body
type); the third-person camera's own distance/height stay the player's
absolute settings.

Because the look target comes from the aim ray and not from the camera, the
camera can be moved without the crosshair lying: aiming upward would swing a
follow-behind camera into the ground, so it is held at
`THIRD_PERSON_MIN_CAMERA_HEIGHT` above the character's feet and the crosshair
stays put. Movement input is camera-relative (`updatePlayerPosition` rotates it
by the camera yaw), which is what keeps the character facing roughly the way
the camera aims while they move — `useCharacterRotationController` still turns
the model to face its velocity, not the camera.

### First-person view model (`game/items/FirstPersonHeldItem.tsx`)
First person hides the whole character model, so the equipped hotbar item is
shown Minecraft-style instead: the item plus a fist and forearm (skin/shirt
colors from the controlled character's appearance), rendered as a *child of
the camera* (mounted inside `camera.tsx`'s `<PerspectiveCamera>` while
first-person is active), so it rides every camera move for free. Which lower
screen corner it sits in is the game menu's "Primary Hand" setting
(`lib/Handedness.ts` + the persisted `stores/useHandednessStore.ts`) — a
presentation-only choice that never touches the server, and deliberately not
applied to the third-person rig, whose combat clips are authored for the
right (weapon) arm. All motion comes from the pure
`game/items/firstPersonHeldItemPose.ts` (unit tested, no three.js): a
handedness-mirrored rest pose, a walk bob paced by the locally predicted
speed, and swing/cast arcs shaped by `sin(progress·π)` so they depart from
and return to rest with no crossfade. The arcs replay the same
`useLocalPlayerCombatStore` one-shot the third-person animations play from —
`useCombatControls` triggers `attacking` for melee *and* for block
place/break (the Minecraft place gesture), and `casting` for spells — so the
two views always agree on when an action happened. Items grip exactly like
the third-person hand: `HeldItemModel` with the item's
`getHeldItemForwardTiltRadians` carry tilt (negated — the character tips
items toward +Z, the camera looks down -Z).

### Equipping items (the pocket swap)
Changing the held item — equipping another hotbar slot, or picking a
different "Held item" in the character editor — never pops the model:
the item in hand shrinks and slides down into the character's pocket, and
once it is gone the new item grows back out of the pocket into the hand.
The whole timeline is the pure `game/items/heldItemSwap.ts` (unit tested, no
three.js): one swap is a *stow* up to the handoff at the midpoint and a
*draw* after it, with the pose (scale, pocket drop, tuck tilt) shaped by
`|cos(progress·π)|` so it leaves and re-enters the hand without a jolt and
is exactly gone on the handoff frame where the rendered model switches.
`beginHeldItemSwap` decides where a swap starts: from the top when something
is held, straight at the handoff when the hand is empty (nothing to stow),
and — when a swap interrupts another, as flicking through the hotbar does —
from whatever is visible *right now* at the progress where it is that size
(the draw phase mirrors the stow, so a half-drawn item shrinks back from
exactly where it was).

`useHeldItemSwapAnimation(itemTypeId)` is the R3F hook that runs it: it
returns the item type to *show* (which lags the requested one by the stow
half) and a group ref whose scale/offset/tilt it drives per frame, reading
`performance.now()` from the frame loop like the combat one-shots, so the
only re-render per swap is the one at the handoff. Both hands go through
it: `SwappableHeldItem` (mounted by the rig's `Arm`, so the character editor
preview gets the animation for free) wraps the third-person grip, and
`FirstPersonHeldItem` uses the hook directly (with the tuck direction
negated like the carry tilt) and also feeds the swap progress into
`getFirstPersonHeldItemPose` as `equip`, which dips the whole view-model
hand toward the bottom of the screen, deepest at the handoff. The animated
groups stay mounted while the hand is empty so a draw into an empty hand
has its pose in place before the item mounts. Since held items are not
synced to other clients yet, remote players never swap.

The swap also sounds: the `equip_swap` swish (a soft cloth rustle, quieter
than the combat sounds since flicking through the hotbar plays it on every
handoff) fires exactly at the handoff. It is wired at the inventory rather
than inside the animation hook — that hook runs once per hand showing the
item, and the third-person rig stays mounted under the first-person view
model, so playing from it would double the sound.
`hooks/useHeldItemSwapSound.ts` (mounted by `GameLogicProvider`) follows the
equipped item type through the same pure `beginHeldItemSwap` timeline and
arms a timer for `getHeldItemSwapHandoffAtMs`, re-arming it when a swap
interrupts another, so the swish lands on the frame the hands switch
models.

### Crouching
Crouch is a held input (Control or C) rather than a toggle: `crouch` rides
along in `ClientControlsInput`, so `updatePlayerPosition` scales the movement
force by `CROUCH_MOVEMENT_SPEED_MULTIPLIER` for the server simulation and the
client prediction alike (top speed is proportional to that force, so a
crouching player tops out at a fraction of the standing speed). Jumping still
works while crouched.

Crouching cannot be inferred from a velocity, so it travels with the player's
movement data: the state builder stamps it from the input it simulated, the
post-tick broadcast puts it in `playerMoved`, and the client stores it per
player — which is what lets *other* players' characters play the crouch
clips. The character this client controls skips that round trip and reads
`useLocalPlayerCrouchStore`, written by `useMovementControls` (the same trick
the locally predicted velocity uses). That store also eases the first-person
camera down to the crouched eye level (`FIRST_PERSON_CROUCH_EYE_DROP`).

The crouch clips are geometry, not just posing: bending the legs would lift
the feet off the ground, so each keyframe drops the torso *and* both legs by
however much the bent legs give back (the legs are siblings of the torso in
the rig). `clips/crouch-pose.test.ts` re-derives the ankle height from the
model's own joints to keep the hand-authored poses honest.

### Shared Package (`packages/lorahworld-common/src/`)
- `GameState/` - Server game state schema and builder (Zod validated)
- `SocketEvents/` - TypeScript interfaces for Socket.IO events (ClientToServer, ServerToClient)
- `player/` - Player types, character schema (unique id + unique name + per-character appearance), appearance, movement data
- `physics/` - Shared physics calculations (server simulation and client prediction); ground height comes from a terrain sampler so ramps are walkable and cliffs act as walls
- `Terrain.ts` - Terrain definition schemas: geometry types `flat`, `shallow_ramp`, `steep_ramp`, and `cliff` (vertical trapezoid faces), with terrain types `GRASS`, `OCEAN`, `STONE`, `SAND`, `DIRT`
- `TerrainGeometry.ts` - Shared surface-height/corner math and the ground height sampler
- `ChunkTerrainGenerator/` - Terrain generator registry (`flat_v1` legacy flat world; `hills_v1` seeded value-noise hills; `biome_v1` biomes — the default for new worlds; shared border-sealing helpers in `chunk-border-helpers.ts`)
- `TerrainMap.ts` - In-memory chunk → terrain map; lazily generates missing chunks (terrain and, when the world's block record is attached, the chunk's generated blocks) and reports them via `onChunkGenerated` (used for DB persistence)
- `Blocks/` - The voxel building layer (see Voxel blocks below)
- `Inventory/` - Item types, stack rules, block drop tables, and the dropped-item state schema (see Inventory & Items below)
- `PlayerStats/` - The character stat registry, stat block schema, and the pure modifier formulas the simulation applies (see Player stats below)
- `ChunkCoordinates/` - Chunk coordinate system (chunk y maps to world z)

### Socket.IO Events
- **Client→Server**: `playerJoin` (uid + character_id), `playerMove` (movement keys + crouch + camera yaw), `meleeAttack`, `castSpell` (names the spell by id), `placeBlock` (lattice cell + block type + the equipped `inventory_slot` the block is taken from; a PORTAL placement additionally names its `portal_destination` world, which the socket layer verifies exists and is not the current world before the request reaches the game loop), `breakBlock` (lattice cell), `moveInventoryItem` (reorder the requester's own slots: from/to slot indices over the whole inventory), `dropInventoryItem` (throw items out of a slot onto the ground: slot + optional quantity + yaw), `playerLeave`, `queryMyCharacters`, `createCharacter`, `updateCharacterAppearance`, `deleteCharacter`, `queryTerrain` (answered to the requester only, clamped to `client_max_render_distance` chunks around their position — admins may query anywhere), `setTime` (admin only: daylight cycle + optional world, acknowledged), `queryWorlds` (admin only: every stored world with creation time and live loaded/player-count state, acknowledged), `deleteWorld` (admin only: permanently delete a world, kicking its players to the lobby; the default world is re-created from scratch afterwards; acknowledged), `swapWorld` (admin only: move the requester into another world, refusing unknown worlds unless `create` is passed; only initiates the swap — see World swapping & portals; acknowledged), `healPlayer` (admin only: restore a player's health to full — the requester, or a character name / uid in any world; acknowledged with the game loop's real outcome), `giveItem` (admin only: stack items into a player's inventory, target resolved like `healPlayer`; acknowledged with how many landed and how many did not fit)
- **Server→Client**: `myCharacters`, `characterCreated`, `characterUpdated`, `characterDeleted`, `characterActionRejected`, `joinRejected`, `playerJoinedWorld`, `playerLeft`, `playerMoved` (position/velocity + crouch state), `playerSpawned`, `playerStateUpdated` (health + mana, each with its per-player maximum, plus the player's stat block), `mobStateUpdated`, `mobDespawned`, `projectileSpawned`, `projectileRemoved`, `entityDamaged`, `blockPlaced`, `blockBroken`, `inventoryUpdated` (a snapshot of the recipient's own inventory slots, sent to their per-player room whenever they change — on join, pickup, placement, reorder, throw), `droppedItemUpdated` (a dropped item appeared, moved or shrank; per tick while it flies, once when it rests, and per existing drop to a joining player), `droppedItemRemoved` (picked up — naming who — or expired), `timeSync`, `terrainLoaded` (chunk terrain + those chunks' blocks + the covered chunk coordinates; sent to the one player who needs the chunks, not the world), `worldDeleted` (sent to each kicked player once a world deletion completes, naming a destination — another world or the lobby; the client rejoins in place or returns to the lobby), `worldSwapped` (sent to a player being moved into another world — admin `swapWorld` or portal contact; the client clears its world-scoped stores and rejoins in place, and the server routes that join into the destination)

### Voxel blocks (`packages/lorahworld-common/src/Blocks/`)
Blocks are unit cubes snapped to the world-aligned integer lattice (cell
`(x, y, z)` spans `[x, x+1)` on each axis), independent of the terrain
surface — so blocks placed along sloped terrain sit on one global grid,
partially embedding into slopes where the surface rises through their cell.
`BlockType.ts` is the registry (`DIRT`, `SAND`, `STONE`, `WOOD_LOG`,
`LEAVES`, `PORTAL`, plus the ground decorations `TALL_GRASS`, `FLOWER`,
`STONES` — each with a `solid` flag and a `shape`: `cube`, `cross` for the
Minecraft-style crossed sprite planes of plants, or `rock_pile`; every
non-cubic shape is non-solid, so a decoration is walked through and never
stood on), `WorldBlockData.ts` is the per-world
record living in the game state next to the terrain (cell-keyed blocks + a
chunk index + a monotonic `revision` the ground-sampler caches invalidate
on), and `block-collision.ts` folds solid blocks into the shared heightfield
physics: the top of the tallest solid block in a column becomes ground, so
placed blocks are stood on and collided with identically in server
simulation, client prediction, mob AI, and projectile sweeps. Non-solid
blocks (leaves) never collide, which keeps the space beneath tree canopies
walkable. `block-raycast.ts` ray-marches the aim ray against blocks and the
terrain surface for placement/break targeting.

Wire flow: `placeBlock`/`breakBlock` are discrete inputs like the combat
actions (validated, uid-stamped in `WorldManager`, queued into the game
loop); the state builder resolves them (reach, cell occupancy, world-y
bounds, no burying below the terrain, no placing a solid block through a
player) and drains a block edit log the post-tick broadcast turns into
`blockPlaced`/`blockBroken` events and the worker forwards for persistence
(through the world's single write queue — see the Database section).
Chunk streaming sends each chunk's blocks with its terrain in
`terrainLoaded`.

On the client, blocks live in `stores/useBlocksStore` and render as one
`InstancedMesh` per block type *variant* (`game/world/blocks/BlocksRenderer.tsx`;
the per-group instance buffer grows in allocation steps as block counts
do, with matrices written in a layout effect so growth and additions never
flash; `block-instance-mesh.ts` does that writing and recomputes the mesh's
bounding sphere with it — three.js frustum-culls a whole InstancedMesh
against a sphere it computes lazily once and never refreshes, so without
the recompute every chunk streamed in later was culled along with the
first chunk's blocks whenever that cluster left the camera's view). `block-appearance.ts` owns the shared geometry per shape (unit
cube, crossed planes, a merged pile of three flattened dodecahedra) and
builds each type's material (textured cube faces, alpha-tested cut-out
sprites for plants, flat-shaded grey for stones — flat colours in
`block-colors.ts`); the pure `block-instance-placement.ts` decides each
instance's transform — cubes fill their cell, plants and stones stand on
the cell floor with a yaw, size and (for flowers) petal-colour variant
hashed from the cell, so meadows never read as a grid of copies. The held
`BlockItemModel` draws the same geometry and material in miniature. The local player's own edits
apply *optimistically*: the store shows the place/break immediately and
records a pending edit that the confirming `blockPlaced`/`blockBroken`
event settles — or that rolls back (restoring the prior state) if no
confirmation arrives within `PENDING_BLOCK_EDIT_TTL_MS`. Chunk snapshot
payloads never overwrite cells with an edit in flight, and
`useCombatControls` mirrors the server's "no placing a solid block through
yourself" check so doomed placements are skipped rather than flashed.
Block items (`dirt_block` … `leaves_block`, `tall_grass`, `flower`,
`stones` — all but `stones` seeded into the hotbar, which is full at ten
slots) declare `use_action: { kind: "place_block" }`, and
clicks follow the Minecraft convention while one is equipped: left click
breaks (mines) the aimed-at block and right click places the held block,
both targeted along the camera's sight line through the crosshair
(`game/world/blocks/aimed-block-target.ts`, shared with the per-frame
`BlockPlacementPreview` ghost/outline, which only shows while a block item
is held). The sight line — not the character-anchored aim ray spells fly
along, which the over-the-shoulder camera sits about a cell off of at block
reach — is marched from the character's side forward, so what the crosshair
covers is what gets targeted and cells behind the player's back never are;
hits are clamped by the server's own reach rule
(`isBlockCellWithinInteractionReach`, shared with `apply-block-edit.ts`).
Generated tree blocks are breakable like player-placed ones. Breaking a
block drops its item on the ground and placing one consumes it from the
inventory — see Inventory & Items.

### Terrain & block textures (`game/world/textures/`)
There are no texture asset files: every surface is a hand-authored pixel-art
*recipe* (base colour, noise contrast, flecks, cracks, bark stripes) in
`pixel-textures.ts`, rendered deterministically into an RGBA buffer by
tileable value noise (the lattice wraps at the texture edge, hashed through
the shared terrain-generator `hashLatticePoint`) — pure, DOM-free and unit
tested like the synthesized sounds. `texture-factory.ts` wraps the buffers
in cached three.js `DataTexture`s (nearest-neighbour magnification for the
pixel look, mipmapped surfaces). Everything is authored at
`PIXELS_PER_WORLD_UNIT` (16): terrain tiles span `TERRAIN_TEXTURE_WORLD_SPAN`
(4 units) and are mapped in *world space* by `TerrainRenderer` (surfaces
projected from above, cliff faces from the side by their world height), so
the pattern runs seamlessly across tile borders and never stretches with a
tile; cube block faces are 1-unit cuts of the *same* recipes, so a dirt
block matches the dirt cliff band. Cliff faces render the texture of the
geological layer they expose (dirt, sand, stone), darkened by
`CLIFF_FACE_TINT`. The plant sprites (grass tuft, four flower colours) and
the stones icon are palette-row sprites in the same module;
`scripts/render-item-icons.ts` writes them out as the `public/items` PNGs
so a decoration's hotbar icon is exactly its in-world sprite.

### Terrain streaming & render distance
Two paths stream chunks to a client, both answered per player (unicast):
the server pushes the `chunk_render_distance` square around a player on
join and on every chunk border cross, and the client's `TerrainProvider`
queries whatever its (possibly larger) render distance still needs —
skipping chunks it already holds and the square the server is about to push
(`lib/ChunkStreaming.ts` computes the missing ranges). The render distance
is a player setting (game menu slider, persisted in
`stores/useRenderDistanceStore.ts`, bounded by the server's
`client_max_render_distance` from the public config — the same cap the
server enforces on `queryTerrain`). `terrainLoaded` payloads name the
chunks they cover; the terrain store marks them loaded so re-streamed
payloads are dropped instead of churning rendering and physics (loaded
chunks stay current through the live `blockPlaced`/`blockBroken` events),
and chunks beyond the keep radius (render distance + a small buffer) are
evicted — and un-marked, so re-approaching them accepts the fresh payload.
`PhysicsEngineProvider` coalesces ground-sampler rebuilds to one per
animation frame, so a chunk payload plus its block edits rebuild collision
once.

### Biome terrain generation (`biome_v1`)
The default generator for new worlds. Two seeded noise fields decide each
chunk deterministically: elevation quantizes into height levels (-2..8;
below 0 is ocean) and moisture splits the land into desert / plains /
forest. Derived biomes: `ocean` (flat water), `beach` (low land bordering
ocean — sand), `desert` (sand), `plains` (grass, rare lone trees), `forest`
(grass, 1-2 voxel trees per chunk), `mountains` (level ≥ 5, bare stone).
Chunk surfaces are flat tiles or ramps exactly like `hills_v1`, but the
cliff faces sealing border gaps are split into geological layers: a topsoil
band one height level deep directly beneath the higher surface (DIRT under
grass, SAND under sand, STONE under stone) with STONE below it — the
"stone beneath the dirt". Trees are emitted as blocks by the generator's
`generateChunkBlocks` (trunks rooted on the surface, canopies of non-solid
leaves), always fully inside their own chunk so generation stays
per-chunk-independent, and persisted with the chunk. The same pass scatters
ground decorations from `planChunkDecorations`: non-solid `TALL_GRASS`,
`FLOWER` and `STONES` blocks resting on the surface of flat land chunks,
rolled per biome from `BIOME_DECORATION_COUNTS` (grassy, flowery plains;
sparser forest undergrowth; loose stones on beaches, deserts and
mountains), never on a tree trunk's cell. The spawn plaza stays flat grass
with no trees or decorations. (Generator ids must satisfy the base64url id
schema, which rejects lengths of 4n+1 — hence `biome_v1`, not `biomes_v1`.)

### Test worlds (`packages/lorahworld-common/src/TestWorlds/`)
A hardcoded set of deterministic fixture worlds for e2e gameplay tests: each
pairs a fixed world id with a hand-authored, *seed-independent* terrain
generator laying out an exact scene, so tests can assert on exact
coordinates. Both current fixtures declare `mob_spawning: "peaceful"`, so a
randomly spawned mob can never wander into (and flake) a non-combat test.
Currently `test-flat` (an endless flat grass plane — terrain
out of the picture) and `test-bridge` (flat grass split by a north-south
stone trench one chunk wide and four levels deep, crossed in chunk row 0 by
a one-block-wide stone walkway whose top is flush with the rims — crossing
dry-shod is only possible if voxel block collision holds the player up;
`bridgeTestWorldLayout(chunk_size)` hands tests the exact geometry). The
fixture generators resolve through the terrain generator registry like any
other (so worlds rows can store them and config validation accepts them)
but are excluded from `listTerrainGenerators()` — the world-generator set
players pick from. The wiki's `/docs/terrain-generators` page documents
them anyway, in their own "Test world generators" section with a "Test
only" badge and fixture stats (the test world served, its mob spawning
setting, seed independence) derived from the TestWorlds registry — so a
new test world documents itself. Two ways to use a test world:
in-process e2e tests run the real game loop against it
(`apps/lorahworld-server/src/game-loop/TestWorldsE2E.test.ts` joins,
spawns, streams chunks with the fixture generator, and walks a player
across the bridge with real movement inputs); or boot a real server into
one with `DEFAULT_WORLD_ID=test-bridge` (with `DEFAULT_TERRAIN_GENERATOR`
unset, the config loader picks the test world's generator up
automatically, and main.ts logs that a test world is being served). Adding
a test world is one fixture module (world + generator) plus a registry
entry in `TestWorlds/registry.ts`.

### Combat, mana & mobs
Shared combat lives in `packages/lorahworld-common/src/Combat/`: tuning
constants (melee damage/range/cooldown, mana regen, cast origin, mob spawn
caps), the mob type registry (`MOB_TYPES`: `slime`, `imp` — stats only; the
models are client-side, registered per mob type in
`game/world/mobs/mob-models.ts`, which both the in-world mob renderer and the
wiki's mob previews read), the spell registry (`SPELLS`, see below),
melee-arc / projectile-sweep / aim math, and the Zod schemas for the `mobs`
and `projectiles` records in the game state. Player state carries
`mana`/`max_mana` (config `max_mana`) plus melee/cast cooldown ticks.

**Spells are data, not events.** `Combat/Spell.ts` holds the `SpellId` union
and a `SpellDefinition` per spell (mana cost, cooldown, a pixel art
`icon_path` under the client's `public/spells/`, and a `projectile` config:
projectile type, damage, speed, lifetime, hit radius) and the
`governing_stat` — the caster's magic stat that scales its damage
(`fireball` → `fire_magic`, `waterball` → `water_magic`; see Player stats).
The wire protocol is generic — clients send one `castSpell` event naming a
`spell_id`, and the server resolves cost and behaviour from the registry —
so adding a spell is a registry entry (plus a projectile type and client
model if it needs a new one), not a new socket event. Spawned projectiles
copy their hit radius and their *stat-scaled* damage out of the spell
definition at cast time, so projectile flight simulation is identical for
every spell and never needs to know who cast it. Two spells exist: the
fire staff's `fireball` and the water staff's `waterball` (cheaper, faster,
softer). On the client each projectile type registers its in-flight model
and impact burst in `game/world/projectiles/projectile-models.ts`
(`PROJECTILE_MODELS`, the projectile counterpart of `mob-models.ts`), which
`ProjectileRenderer` and `useHandleCombatEvents` both read.

Combat actions are discrete socket events (movement inputs are coalesced to
the latest per tick, so an "attack" flag would drop swings): the server
validates them, stamps the uid from the socket's world association
(`WorldManager`), and queues them into the game loop. The state builder
resolves melee swings (arc in front of the attacker, hits mobs and players)
and spell casts (mana + cooldown gated, straight-line projectile) during
input processing; simulation then regenerates mana, runs mob AI
(wander → aggro → chase → melee), sweeps projectiles against
entities/terrain, and spawns mobs near living players on an interval —
unless the world's `mob_spawning` setting (from its `worlds` row, default
`standard`, configurable via `DEFAULT_MOB_SPAWNING` for the default world)
is `peaceful`, in which case no mobs ever spawn.
Everything combat does is recorded in a combat log the post-tick broadcast
turns into events; deaths reuse the existing respawn flow.

Combat resolution lives in `GameState/simulation/` rather than in the
builder itself: the discrete actions (`apply-melee-attack`,
`apply-cast-spell`), the per-tick steps (`simulate-mobs`,
`simulate-projectiles`, `spawn-mobs`), and the `apply-damage` helpers they
all share. Each is a plain function taking `ICombatSimulationOpts` — the
state to mutate, the config, a snapshot of living players, and a `log`
callback for combat log entries — so it can be read and tested on its own;
`game-state-builder.ts` keeps one-line methods that hand it that context.
Ground height sampling (cached per terrain record) is shared from
`GameState/ground-sampler.ts`.

On the client, left click uses the equipped hotbar item while the pointer is
locked (`useCombatControls`). What that does is declared by the item type's
`use_action` (see Inventory & Items) rather than hard-coded per item: a
`melee` action sends `meleeAttack` with the camera yaw, a `spell` action
sends `castSpell` with its spell id plus yaw + pitch. Mobs and projectiles
render from Zustand stores fed by `useHandleCombatEvents` — per-tick
snapshots reach the frame loop through ref subscriptions (never React
re-renders), mobs dead-reckon exactly like remote players, and projectiles
extrapolate their straight-line flight from the single spawn event. The HUD
shows a mana bar under the health bar, a crosshair while pointer-locked, and
a red vignette when the local player takes damage; mobs carry billboard
health bars and flash red when hit.

### Audio (`apps/lorahworld-client/src/game/audio/`)
Sound effects are synthesized in the browser with the Web Audio API — there
are no audio asset files. Each effect is a hand-authored synth recipe (like
the hand-authored animation clips): tone and noise layers with frequency
sweeps and gain envelopes, typed in `SoundEffectDefinition.ts` and registered
in `sound-effects.ts` (`SoundEffectId`: `melee_attack`, `cast_spell`,
`take_damage`, `equip_swap`). `scheduleSoundEffect.ts` interprets a recipe into a node
graph against a narrow structural slice of the Web Audio API, so its tests
drive it with a recording fake context (bun tests have no DOM) and assert on
the scheduled graph; `sound-effects.test.ts` pins registry invariants the API
enforces at play time (e.g. exponential ramps need positive frequencies).

`GameAudioPlayer.ts` owns the lazily created shared `AudioContext`, a master
gain, and the white-noise buffer that noise layers loop —
`playSoundEffect(id)` is the whole public surface and is a safe no-op without
audio output (SSR). Browsers keep a context suspended until a user gesture,
so `useGameAudioUnlock` (mounted by `GameLogicProvider`) resumes it on the
first click or key press. Sounds are wired at the event sites, matching how
the visual effects are poked: `useCombatControls` plays the melee/cast sound
at click time alongside `triggerAction` (locally immediate, like the action
animations), and `useHandleCombatEvents` plays `take_damage` when an
`entityDamaged` event targets the local player (the same branch that flashes
the damage vignette). Adding a sound is a registry entry plus a
`playSoundEffect` call.

### Game server password
`GAME_SERVER_PASSWORD` (optional; passed through by `docker-compose.yml` to the
production and development server services) gates the whole server behind a
shared password. `setup-game-server-password-middleware.ts` is registered
*before* the auth middleware, so a socket that does not present the password in
its handshake (`auth.password`, or the `x-lorahworld-game-server-password`
header for non-browser clients) is refused before its access token is
validated — in both the real and insecure-dev auth modes. The comparison runs
through `utils/timingSafeCompare.ts` (SHA-256 digests + `timingSafeEqual`), and
the password is stripped from the public config in `toPublicServerConfig`. On
the client the value comes from the `/connect` form and is folded into the
handshake by `lib/GameServerHandshakeAuth.ts`; blank means "no password".

The form's "Remember password?" checkbox saves the password per server in
`hooks/useRememberedGameServerPasswordsStore.ts` — a persisted URL => password
map whose keying and autofill rules are the pure helpers in
`lib/RememberedGameServerPasswords.ts` (URLs are normalized so
`http://HOST:4269/` and `http://host:4269` are one entry). Submitting the form
populates that server's entry when the box is checked and clears it when it is
not, and pointing the URL field at a server with a remembered password fills it
in (and re-checks the box). Autofill never overwrites or erases a password the
player typed themselves — only one it filled in earlier — and a blank password
is stored as no entry at all.

### World time & admins
Every world keeps its own clock: `WorldTime.ts` (shared) turns "real time
elapsed since the world's epoch" into a daylight cycle phase (0 = sunrise,
0.25 = noon, 0.5 = sunset, 0.75 = midnight), broadcast every tick in `timeSync`
and rendered by the client's `DayNightCycle`.

An admin can move that clock with the `setTime` socket command
(`setTime(daylight_cycle, world | undefined, ack)` — no world means *every*
world). Setting the time does **not** rewrite the world's `time_epoch_ms`:
the `worlds` row records the override (`time_override_phase`,
`time_override_at_ms`, `time_override_by_uid`) — i.e. "this world read phase P
at time T, set by admin U" — and `resolveWorldTimeEpochMs` derives the clock's
effective epoch from it. The clock therefore keeps running normally from
whatever it was set to, the world remembers when its time was last overridden,
and a world that is not currently loaded picks the new time up when it boots.

`admin/WorldTimeController.ts` applies the command to both places at once: it
persists the override (`db/queries/worlds/setWorldTimeOverride.ts`) and pushes
the resolved epoch into every live world worker
(`WorldManager.setWorldTimeEpoch` → `setWorldTimeEpoch` worker message →
`GameLoop.setWorldTimeEpochMs`, read per tick), so the next `timeSync` already
carries the new time.

Who may run it comes from the `admins` table via `admin/IAdminStore.ts`
(`DbAdminStore` in production); `ADMIN_UIDS` seeds rows on boot so a fresh
deployment can bootstrap its first admin, and `admin_uids` is stripped from the
public config like the game server password. On the client the command is the
chat's `/time <sunrise|noon|sunset|midnight|0..1> [world]`
(`game/chat/chat-commands.ts`), which prints the server's acknowledgement —
including its refusal when the player is not an admin.

Two more admin chat commands act on a *player* rather than a world:
`/heal [player]` (the `healPlayer` socket command) tops a living player's
health back up to their maximum, and `/item <item> [quantity] [player]`
(`giveItem`) stacks items into their inventory Minecraft-style and reports
what did not fit (never dropping it on the ground). The player is the
requester when omitted, otherwise a character name (case-insensitive, spaces
allowed — the rest of the line) or a uid, looked up across every world by
`WorldManager.findConnectedPlayer`. Unlike `setTime`, the effect lives inside
a world worker, so `admin/AdminPlayerCommandController.ts` resolves the
target and runs the command through `WorldManager.runAdminPlayerCommand`,
a request-id round trip: an `adminPlayerCommand` worker input → the state
builder's `applyHealPlayer` / `applyGiveItem`
(`GameState/simulation/apply-admin-player-commands.ts`, resolved with the
other discrete actions and exempt from the leaving-player input filter so
it is always answered) → the tick's `onAdminPlayerCommandResults` hook,
fired after the broadcast so the effects reach clients first → an
`adminPlayerCommandResults` worker message → `WorldHandle` settles the
pending promise (or answers `timed_out` / `world_unavailable` itself). The
game loop answers with failure *codes* (`dead`, `not_spawned`,
`inventory_full`, ...) and the controller phrases them for the admin ("You
are dead", "Bob's inventory is full"), so the chat prints what actually
happened rather than that the command was queued.

Admin status is also public: every `serverPlayerList` entry carries `is_admin`
(resolved from one `IAdminStore.list()` per list, not a query per player), and
the lobby's "Players online" list renders a red "Admin" badge next to those
players' names.

Admins also get a worlds overview: the `queryWorlds` socket command (admin
only, answered through its acknowledgement like `setTime`) lists every world
stored on the server — each world's definition and a live snapshot from the
`WorldManager` (whether a worker is running it, and how many players are in
it). The client renders it at `/game/worlds` (`GameWorldsView`) as a
`@schemavaults/ui` Datatable — id, name, terrain generator, creation time
(the definition's `time_epoch_ms`, since a world's clock starts at creation
and `setTime` never rewrites it), the world's current in-game clock reading
(the shared WorldTime helpers `getWorldDaylightCyclePhase` /
`formatDaylightCycleClock`), and loaded/player-count status — so an admin can
inspect worlds without joining the game. The lobby links to it ("Manage Worlds") only
when `useIsActiveUserAdmin` (the active user's own `serverPlayerList` entry)
says the user is an admin; the gating that matters is server-side, so the page
just renders the server's refusal for everyone else.

Worlds can also be deleted from that page (a per-row button behind a
confirmation dialog): the `deleteWorld` socket command (admin only,
acknowledged) runs `admin/WorldDeletionController.ts`, which orders the
deletion carefully — first `WorldManager.closeWorld` silently kicks every
player in the world (associations removed, room left) and tears the worker
down, *awaiting* its queued terrain/block writes, then the world row is
deleted (`world_terrain`/`world_blocks` cascade), and joins into the world id
are refused for the whole deletion so a racing join can never load
half-deleted rows. Deleting the server's *default* world immediately
re-creates it from scratch — fresh clock, and the currently **configured**
`default_terrain_generator` rather than whatever the old world used — which
is how a production server swaps its default world from a legacy generator
(e.g. `hills_v1`) onto the current one (`biome_v1`).

Only after all of that does each kicked socket get its `worldDeleted` event
(`WorldManager.notifyWorldDeleted`), carrying a *destination*: `{ kind:
"world", world }` — into the regenerated default world — when there is one,
`{ kind: "lobby" }` otherwise (including when a deletion fails partway, so
nobody is left frozen in a dead world). Notifying last means a client that
follows a world destination immediately is never refused by the
deletion-in-progress guard. The client's `useHandleWorldDeletedEvent` first
clears the world-scoped stores (terrain, blocks, mobs, projectiles, player
movements — a regenerated world reuses the deleted world's id, so stale
chunks would otherwise bleed into it), then either returns to the lobby with
a toast or rejoins in place: `useWorldRejoinStore`'s generation counter keys
the play page's provider subtree, so bumping it remounts the whole game —
running the normal leave cleanup and re-joining from scratch without leaving
`/game/play`.

### World swapping & portals
Two ways to move a player between worlds, both funnelling into one flow: the
admin chat command `/world <id> [create]` (the `swapWorld` socket command —
refused for unknown worlds unless `create` is passed, in which case the world
springs into existence when the swap lands, since the first join into an
unknown world id creates its row like the default world at boot), and the
PORTAL voxel block, which teleports whoever steps into it.

A swap is never a server-side teleport: `WorldManager.initiateWorldSwap`
records a pending destination per uid (TTL'd; consumed exactly once) and
emits `worldSwapped` to the player's socket, the client clears its
world-scoped stores and leaves-and-rejoins in place (the same
`useWorldRejoinStore` remount the worldDeleted "rejoin" destination uses,
via `useHandleWorldSwappedEvent`), and `WorldManager.join` routes that next
join into the pending destination instead of the default world (falling back
to the default if the destination is mid-deletion). Everything that needs
the database — does the destination world exist? — lives in
`world/WorldSwapController.ts`, which both the socket command and portal
contacts go through.

Portals are ordinary voxel blocks with one extra: the block definition (and
`world_blocks` row, `blockPlaced` event, chunk payload…) carries a
`portal_destination` world id, valid only on PORTAL blocks. The portal item
(`portal_block`, in the default hotbar) places one via the normal build flow;
the destination comes from the client-local `/portal <id|clear>` chat command
(`usePortalDestinationStore`) and rides on `placeBlock`, where the socket
layer refuses destinations that do not exist or name the world being placed
in — so a fresh portal always works, while world *creation* stays behind the
admin command. PORTAL is deliberately non-solid: contact means overlapping
its cell. `GameState/simulation/detect-portal-contacts.ts` scans each tick
(two body-height-scaled samples on the player's center line) and the tick
reports contacts through the `onPortalContacts` hook; the worker throttles
re-reports (~1/s while standing inside), posts them to the main thread
(`portalContacts` message), and the swap controller cools down per player,
checks the destination still exists (a portal whose world was deleted goes
dead rather than resurrecting it), and initiates the same pending-swap flow.
Repeats while the player waits for the remount are absorbed by the
already-pending check.

### HTTP Routes & Healthchecks
Route paths live in `packages/lorahworld-common/src/GameServerHttpRoutes.ts`.
The game server serves `/lorahworld.api-server-id` (auth audience discovery)
and `/lorahworld.healthz`; the deploy webhook serves
`/lorahworld.updater-healthz` (deploy state, proxied by nginx); nginx answers
`/lorahworld.nginx-healthz` itself. The `/connect` form probes all three
(`lib/GameServerStatus.ts` + `useGameServerStatus`) to show whether the server
is online, mid-update, down (VM reachable), or unreachable.

### Characters
Users (auth uid) own multiple characters (`characters` table). The lobby page
(`/game/lobby`) lists the user's characters and lets them create new ones
(globally unique character name), select one to play, or delete one (behind a
confirmation dialog; the server refuses to delete a character that is
currently in a world); the selection persists in localStorage. `playerJoin` only sends the `character_id` — the server loads
the character from Postgres, enforces ownership, and forwards the resolved
character (name + appearance) into the world worker. The character editor
(`/game/character-editor`) names the character it is editing and saves
appearance changes to the selected character via
`updateCharacterAppearance` (and keeps a local draft used to seed new
characters).

### Character height & body type
Two appearance options change the character's *dimensions*, not just its
colors: `height` (a multiplier bounded by `CHARACTER_HEIGHT_SCALE` in
`player/character-height.ts`, which the schema and the editor's slider both
read) and `bodyType` (`male` | `female`, `player/valid-body-types.ts`).

Height is never read raw: `getCharacterHeightScale` resolves an appearance to
a clamped scale, and every body-anchored measurement is a scale-1 base
constant times it. On the client the whole rig renders inside one uniformly
scaled group (`CharacterModel`), which is what keeps the hand-authored
animation clips honest — their position tracks (crouch hip drops, run bobs)
are authored in classic-rig units and scale with the parent group exactly as
the shorter/longer limbs do — and scales held items with the hand gripping
them. Everything that must agree with the drawn body derives the same way:
spell cast height and the player hitbox on the server simulation
(`Combat/character-metrics.ts`, reading `state.player_appearances`), the
block-placement crush check (`PLAYER_BODY_HEIGHT` × scale), the first-person
eye level and third-person aim ray (`lib/CameraPosition.ts`), the aim ray for
block targeting, and the headshot framing. A tall character is a
proportionally bigger target; a short one casts from a proportionally lower
origin the crosshair still marks. The overhead health bar goes one step
further: it anchors to the *measured* top of the character's rendered rig
(`measureCharacterModelTopY`, reading the `CHARACTER_RIG_NAME` group), so
tall hair and scaled-up heads push the bar upward instead of poking through
it — the scale-derived constant is only the pre-measurement fallback.

Body type shapes the silhouette rather than the size: `PlayerModelShape`
takes `{ bodyType }` and narrows the shoulder joints for the female build
(the arms follow their sockets inward), while `Torso.tsx` / `Arm.tsx` pick
per-body-type mesh radii — slimmer deltoid spheres, a softer chest taper, a
slimmer waist over slightly rounder hips. `CharacterModel` builds the
per-appearance shape and provides it through
`BaseCharacterModelJointsContext`, shadowing the app-level base-shape
provider, so the body-part components did not change how they read joints.
Joint heights are identical across body types, so body type alone never
affects physics or combat.

### Character headshots
`lib/character-headshot/` renders a small head-and-shoulders portrait from a
`PlayerAppearanceDefinition`, entirely on the client — there are no headshot
assets and the server never renders one. It draws the **real**
`CharacterModel` offscreen rather than reimplementing the character in 2D, so
a change to the model (a new hair style, a reshaped head) shows up in
headshots for free.

`renderCharacterHeadshot.tsx` owns a single shared offscreen canvas, WebGL
context and R3F root (`createRoot` from `@react-three/fiber` — note it must
`extend(THREE)` itself, which `<Canvas>` normally does): browsers cap live
WebGL contexts, so a lobby full of players cannot have one each, and renders
are queued through it one at a time. React renders that root concurrently, so
the scene reports its own commit through a `useLayoutEffect` and the renderer
waits for that before measuring and drawing — `flushSync` does *not* flush the
initial mount. Lighting matches the character editor's preview (ambient +
directional + a `RoomEnvironment` PMREM baked once), no animation mixer is
attached so the rig sits in its idle rest pose, and one frame is drawn through
an orthographic camera aimed by `headshot-framing.ts`. That framing measures
the model's own bounding box for the top of the shot and the shared rig's
shoulder joint for the bottom, so tall hair and scaled heads stay in frame
without hard-coding any geometry.

`createCharacterHeadshotDataUrl.ts` is the public (async) entry point: it
caches by `characterAppearanceCacheKey` (key-sorted, so equal appearances from
the socket and the editor hit one entry) and `import()`s the renderer lazily,
keeping three.js out of the bundle for pages that draw no headshots.
`components/character-headshot/` renders the result with
`image-rendering: pixelated` (or a "?" when the player has no character), and
`components/character-editor/character-headshot-preview.tsx` overlays a live
one on the editor's 3D preview.

The `serverPlayerList` event carries `character_appearance` alongside
`character_id`/`character_name` (all three set together, enforced by the
refinements in `SocketEvents/character-identity-pairing.ts`), which is what
lets the lobby's "Players online" list draw a headshot per player. The server
only knows a character once its player joins a world, so lobby-only players
show the "?" placeholder — except the active user, whose locally selected
character is used as a fallback.

### Inventory & Items
Item types live in `packages/lorahworld-common/src/Inventory/`: `ItemTypeId`
(`tree_stick` — the melee weapon —, `fire_staff` and `water_staff`, which
cast fireballs and waterballs, and
the buildable block items `dirt_block` … `portal_block`), a metadata
registry (`ITEM_TYPES`: display name, description, pixel art `icon_path`
under the client's `public/`, the item's `use_action`, and its
`max_stack_size` — tools stack to one, blocks Minecraft-style to 64), and
the capacity constants: `HOTBAR_SLOT_COUNT` (10) and `INVENTORY_CAPACITY`
(40 — the hotbar row plus three backpack rows; the hotbar is the first ten
slots of the one inventory, so slot indices are shared). An
`IInventoryItem` is a *stack* (`quantity`); the pure `inventory-slots.ts`
(unit tested) is every slot operation both sides share —
`addItemToInventory` tops up matching stacks hotbar-first before opening
new ones and reports what did not fit, `moveInventoryItem` moves / merges /
swaps, `removeFromInventorySlot` splits a partial take off as its own
stack. `ItemUseAction` is what using the item does — `{ kind: "melee" }`,
`{ kind: "spell", spell_id }`, or `{ kind: "place_block", block_type }` —
which is how the combat controls stay generic: a new spell focus or block
is a registry entry, not a branch in the click handler.

**The inventory is server-authoritative.** It lives in the game state
(`player_inventories`, uid => `{ slots }`), created empty on `joinGame` —
players spawn with empty pockets and everything comes from the world —
and dropped on leave (nothing persists across leave/rejoin or a world swap
yet). The builder records changes in an *inventory log*
(`Inventory/InventoryLogEntry.ts`, drained per tick like the combat log)
whose entries name *what* changed; the post-tick broadcast reads the
current inventory out of the final state and unicasts one `inventoryUpdated`
snapshot per changed inventory per tick to its owner's room. The client
store (`@/stores/useInventoryStore`) simply mirrors the latest snapshot plus
the locally selected hotbar slot; there is no optimistic inventory edit.
`placeBlock` names the equipped `inventory_slot`: `apply-block-edit.ts`
refuses the placement unless that slot holds an item whose `use_action`
places the requested block type, and takes one from the stack on success
(the socket layer's PORTAL gating is unchanged).

**Item drops** (`Inventory/DroppedItem.ts` tuning + schema,
`GameState/simulation/dropped-items.ts`): `dropped_items` in the game state
holds every stack lying or flying in the world. Breaking a block rolls its
drop table (`Inventory/block-drops.ts`: every block drops the item that
places it back; leaves additionally shed a `tree_stick` a quarter of the
time, which is how an empty-handed player finds a weapon — the staves
have no drop source yet, so they come from the admin `/item` command) and
pops the drops out of the cell with a little
scatter; `dropInventoryItem` (the Q key drops one of the equipped item, the
inventory menu drops one or a whole picked stack) throws them forward from
chest height. `simulateDroppedItems` runs each tick after the mobs and
projectiles: gravity until the drop lands on the shared ground sampler
(terrain + solid blocks — a drop on a placed block stays on it, one whose
floor is mined out falls again), then friction to rest; only drops that
moved are logged, so a resting field costs no bandwidth. Drops expire after
`DROPPED_ITEM_LIFETIME_SECONDS`. `collectDroppedItems` then hands
collectable drops (past their `pickup_ready_tick` — short for block drops,
longer for thrown ones so a throw does not bounce straight back) to living
players within `DROPPED_ITEM_PICKUP_RADIUS` of the drop; a partial fit
shrinks the drop, a full inventory leaves it. Everything is broadcast
through `droppedItemUpdated` / `droppedItemRemoved` (the update event is
also the catch-up snapshot a joining player gets per existing drop), and
the client keeps them in `@/stores/useDroppedItemsStore` and renders them
with `game/world/items/DroppedItemsRenderer.tsx` — each drop is the item
type's held model hovering and spinning Minecraft-style, dead-reckoned
while flying like a mob and pinned to the snapshot once resting.

On the client the hotbar (`game/hud/Hotbar.tsx`) renders the first row of
slots with their icons and stack counts (`inventory/ItemSlotContents.tsx`,
shared with the menu); number keys 1-9/0
(`game/controls/useHotbarKeyBindings.ts`) or clicking equip a slot, and the
equipped item is rendered into the character's right hand — each item type
registers its own R3F model in `game/items/` (grip at origin, length along
+Y), attached to the hand joint inside the animated arm rig so swings carry
it. `game/items/HeldItemGrip.ts` holds the forward tilt each item is carried
at — a shared default plus per-item-type overrides (`tree_stick` is held
closer to perpendicular with the arm). Left click with anything that is not
a weapon or spell focus — a block item, or an empty hand — mines the aimed
block (`useCombatControls`), so an empty-handed spawn can gather. The
**inventory menu** (`game/hud/inventory/InventoryDialog.tsx`, toggled by the
I key through `useInventoryOpenStore` + `useInventoryKeyBindings`, which
also frees the pointer lock; the hotbar keys, chat keys, combat clicks and
movement all pause while it is open, and the game loop's Escape handling
treats it like the chat so closing it never opens the game menu) is a grid
of `InventoryMenuPanel`s: the "Character" sheet
(`InventoryStatsPanel.tsx` — headshot, name, health and mana against their
maximums, and one row per stat in the shared registry, read off the
player's latest `playerStateUpdated` broadcast; a future panel is another
entry in the grid)
beside the "Items" panel, whose `InventorySlotGrid` shows the backpack rows
over the hotbar row. Organizing is click-to-move — the pure
`inventory-menu-selection.ts` picks a stack up on the first click and
completes a `moveInventoryItem` on the second — and the footer's "Drop one"
/ "Drop stack" throw the picked stack. The character editor's "Held item"
selector previews any item in-hand without touching the inventory. The
wiki's item entries show each item's stack size and the blocks that drop it.

### Player stats (`packages/lorahworld-common/src/PlayerStats/`)
Every character carries a stat block — `attack`, `defense`, `speed`,
`stamina`, `fire_magic`, `water_magic` — defined like items and spells as
a registry: `playerStatIds` types `PlayerStatId`, `PLAYER_STATS` holds each
stat's display name, description, category and `base_value`, and
`createPlayerStatsSchema` / `createDefaultPlayerStats` are built from the
id list. Adding a stat is one id plus one registry entry: the game state
schema, the `playerStateUpdated` wire schema, the inventory menu's
character sheet and the wiki's `/docs/stats` page all walk the list.

**Stats are ratios against `PLAYER_STAT_BASE_VALUE` (10)**, so a fresh
character is a no-op and the shared tuning constants describe them exactly;
20 doubles what a stat governs, 5 halves it. Values are clamped to
`PLAYER_STAT_MIN_VALUE`..`PLAYER_STAT_MAX_VALUE` (1..100) so a ratio never
degenerates. What each stat does lives in the pure, unit-tested
`stat-modifiers.ts`, applied by the server simulation:
- `attack` scales melee damage (`apply-melee-attack.ts`).
- `defense` divides every hit a player takes — mob bites, swings and
  projectiles alike (`apply-damage.ts`'s `damagePlayer`; the logged
  `entityDamaged` amount is the mitigated number that really came off).
- `speed` multiplies the movement force in the shared `updatePlayerPosition`
  (a new optional trailing argument; `PhysicsEngine` keeps a per-player
  multiplier behind `setPlayerMovementSpeedMultiplier`). The server passes
  the stat's multiplier per player, and the client's
  `useSyncLocalPlayerSpeedStat` mirrors the local player's stat into the
  prediction engine — re-applied after `addPlayer`, which starts neutral —
  so prediction and simulation agree.
- `stamina` scales `max_health` when a player spawns (`scaleMaxHealth`),
  which is why `playerStateUpdated` carries `max_health` / `max_mana` and the
  HUD, character sheet and remote health bars read the maximums from the
  broadcast rather than the public config.
- `fire_magic` / `water_magic` scale the damage of the spells whose
  `governing_stat` they are (`apply-cast-spell.ts` stamps the scaled damage
  onto the projectile).

The stat block lives in the game state as `player_stats` (uid => stats),
seeded with the default block on `joinGame` and dropped on leave — it is
keyed by the player rather than the spawn, so it survives death and
respawn (`spawnPlayerFromSchedule` derives max health from it). Nothing
raises a stat yet: every player plays at the base values, and the stats are
not persisted with the character. The system is the hook for progression,
abilities and stat-granting gear to plug into.

### Character editor (`components/character-editor/`)
The editor renders the 3D preview and the customization tabs side by side,
with two full-width rows below them: "Preview Settings" (viewport grid,
auto-rotate) and "Character Data" (the appearance JSON, plus its export/import
buttons — imports are validated with the shared appearance schema and rejected
with a toast when invalid).

The preview header carries "Randomize Character" (a dice roll of every option)
next to "Reset Character". The roll itself is
`lib/randomCharacterAppearance.ts`, a pure function taking an injectable RNG so
it can be tested; it picks from `lib/character-appearance-options.ts`, which is
also what the editor tabs read for their colour swatches and slider bounds — so
a randomized character is always one the editor's own controls could have
built, and widening a slider or adding a swatch changes both at once.

`CharacterEditorProviders` takes a `mode` (`components/character-editor/CharacterEditorMode.ts`):
- `online` — `/game/character-editor`: edits the selected character (falling
  back to the saved local draft) and shows "Save and play".
- `offline` — `/offline-character-appearance-editor`: a standalone sandbox
  linked from the index page. It needs no auth and no game server, always
  starts from the default appearance, never touches the saved character
  stores, and has no "Save and play" button — appearances leave it as
  exported JSON.

### Wiki (`app/docs/` + `components/docs/`)
`/docs` is an in-client wiki, linked from the index page. It needs neither an
account nor a game server (so it sits outside the `(authenticated)` route
group) and is rendered from the shared registries rather than hand-written
prose: `/docs/items` walks `ITEM_TYPES` (describing each item by its
`use_action` — a melee weapon gets the shared melee tuning constants, a spell
focus inherits the cost and damage of the spell it casts), `/docs/spells`
walks `SPELLS`, listing the items that cast each spell by filtering the item
registry and linking each spell's governing stat, `/docs/stats` walks
`PLAYER_STATS` (base value, range, effect, and — derived from the spell
registry's `governing_stat` — the spells a magic stat scales),
`/docs/mobs` walks `MOB_TYPES`, and `/docs/terrain-generators`
walks the terrain generator registry (`listTerrainGenerators` — each
generator carries `display_name`/`description` metadata, and its wiki stats
quote the generator's own tuning constants: height levels, biome list, spawn
plaza radius, whether chunks come with voxel decorations), plus a separate
"Test world generators" section walking `listTestWorldTerrainGenerators`
(each tagged "Test only", with stats from its TestWorlds registry entry
instead of tuning constants). The item and
spell pages cross-link through per-entry anchors (`#item-<id>` /
`#spell-<id>`; stat entries anchor as `#stat-<id>`, mob entries as
`#mob-<id>`, generators as `#terrain-generator-<id>`). Adding an item, a
spell, a stat, a mob or a terrain generator therefore documents itself; adding a wiki *page* is a route under
`app/docs/` plus an entry in `components/docs/docs-navigation.ts` (which the
sidebar and the wiki's landing page both render).

The docs pages are server components, and `cn` from `@schemavaults/ui` is a
client-only export — compose plain class strings there instead of calling it.

Each mob entry carries a live 3D turntable of the mob (`mob-preview.tsx`,
which dynamically imports the R3F `mob-preview-scene.tsx`), drawn with the
game's own model from the client mob model registry rather than a screenshot,
so a reshaped mob restyles its wiki entry for free. The camera frames whatever
the model turns out to be by measuring its bounding box (`mob-preview-framing.ts`,
the same trick the character headshots use), and a preview only holds a WebGL
context while it is near the viewport, since browsers cap how many contexts a
page may have and the page draws one canvas per registered mob type.

### Path Aliases
Both client and server use `@/*` to map to `./src/*`. The common package exports are accessed via `@lorahworld/common/*`.
