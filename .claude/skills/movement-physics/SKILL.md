---
name: movement-physics
description: Lorahworld's player movement physics — the fixed-step movement model (updatePlayerPosition, stepPlayerMovement), the player collision body (a box as tall as the character — shorter while crouching — PLAYER_COLLISION_RADIUS wide) and how it meets the world (terrain heightfield + solid blocks as 3D cells — a stair as its half-height tread and step, walked up without jumping: footing, walls swept on half-lattice lines, ceilings, corner sliding, walking out of blocks, spawn placement, crouching under low ceilings and being held in a crouch by them), the client prediction engine (PhysicsEngine, reconcile, setWorldCollision / setPlayerCollisionBody, the incrementally indexed client world collision) and the server's sub-stepped simulation, wading through shallow water and swimming in deep water (floating at the surface, diving, kicking up, hauling out onto a bank), the parkour and lake test worlds and suites, and the sprint-through-the-world e2e suite. Use when the user mentions movement, physics, collision, flying, no-clip or a spectator's flight, water movement, wading, swimming, diving, floating, treading water, climbing out of water, sinking, buoyancy, clipping or walking through walls, getting stuck, jumping onto ledges, walking up stairs, hallways, tunnels, ceilings, head bumps, crouch-walking or being unable to stand up, step-up / step-down, the player body or hitbox for movement, prediction mismatches or rubber-banding, the parkour course, or adding a parkour station.
---

# Movement physics

Shared code: `packages/lorahworld-common/src/physics/`. The server
simulation and client prediction run the *same* step, so anything here
must stay pure and deterministic.

## The step

| File | Role |
| --- | --- |
| `PlayerMovementTuning.ts` | The numbers (speeds, jump, gravity, step-down) and pure helpers; see `character-and-camera` ("Movement feel"). |
| `updatePlayerPosition.ts` | One fixed step (`PHYSICS_FIXED_TIMESTEP`, 1/60 s): jump, gravity, push toward the target speed, friction, stop — then hands the velocity to `collision/step-body-position.ts` to move the body. Takes `(inputs, position, velocity, world?, speedMultiplier?, friction?, body?)`; `world` is an `IWorldCollision` or a bare `TGroundHeightSampler` (treated as terrain only); `body` defaults to `DEFAULT_PLAYER_COLLISION_BODY`. |
| `stepPlayerMovement.ts` | The step *with* sprint stamina and the crouch; opts `{ world, body, movementSpeedMultiplier, friction, maxStamina }`; the result's `crouching` is the crouch the step ran with (held or held down), which the server stores on the movement data and broadcasts in `playerMoved`. The server (`GameState/simulation/step-player-movements.ts`, run by the builder's `updatePlayerPositions`: `physicsSubstepsForTick` gives 1–2 sub-steps per 40 Hz tick) and the prediction (`PlayerPhysicsState.ts`) both call it. |
| `PhysicsEngine.ts` / `IPhysicsEngine.ts` | Client prediction: buffered inputs, `reconcile`, interpolation. `setWorldCollision(world \| null)`, `setPlayerCollisionBody(uid, body)` (+ speed / friction / stamina / movement mode setters) must mirror what the server simulates; `isPlayerCrouching(uid)` is the latest step's crouch. |
| `PlayerMovementMode.ts`, `flight/noclip-flight.ts` | How a body moves: `walking` (everything above) or `noclip_flight` (a spectator's — the game mode's `movement`, see `worlds-and-admin`, "Game modes"). `stepPlayerMovement`'s `movementMode` opt hands a flier to `stepNoclipFlight`: the keys fly along the camera heading at `NOCLIP_FLIGHT_SPEED` (10/s; sprint × `NOCLIP_FLIGHT_SPRINT_MULTIPLIER` 2, i.e. 20/s — about twice a sprinting walker's 10.4, so chunk streaming keeps up), jump rises and crouch sinks at the same speed, the velocity closes `NOCLIP_FLIGHT_VELOCITY_BLEND` (0.2) of the gap to the held speed per step and stops dead under `NOCLIP_FLIGHT_STOP_SPEED` — no gravity, no collision, no water, the body and the effects ignored —, and the feet stay within `NOCLIP_FLIGHT_MIN_Y` / `MAX_Y` (the block lattice's range with a margin). A flight step never counts as a sprint or a crouch, and the stamina refills. The server passes the player's mode from `updatePlayerPositions`; the client sets it with `setPlayerMovementMode` (`useSyncLocalPlayerMovementMode`, re-applied after `addPlayer`). Tests: `flight/NoclipFlight.test.ts` (through walls, hovering, rising and sinking, the height clamp, prediction equal to the server's step). |

## The body and the world (`physics/collision/`)

A player is an axis-aligned box standing on its position: `radius`
(`PLAYER_COLLISION_RADIUS` = 0.4, the same for everyone so a one-block
hallway fits every character) either side, `height` = the character's
standing height and `crouch_height` = their height in the crouch pose
(`getPlayerCollisionBody(appearance)` in `player/character-metrics.ts`,
the crouch from `getCrouchHeadTopDrop` in `player/crouch-pose.ts`; a
taller character needs a taller tunnel). The collision queries take the
plain `ICollisionBox` (`playerCollisionBox(body, crouching)` picks it).

The world (`IWorldCollision`, `WorldCollision.ts`) is the terrain's walkable
surface (a heightfield) plus every solid block as a 3D cell
(`solidBlockCellsInColumn`, ascending y per lattice column). Built by
`createWorldCollision(terrains, blocks, chunk_size)` in
`Blocks/block-collision.ts`; the server caches it per game state
(`worldCollisionForGameState` in `GameState/ground-sampler.ts`) and keeps it
up to date incrementally — chunks `TerrainMap` generated since the last read
(`Terrain/terrain-generation-journal.ts`) have their pieces added to its
`TerrainHeightIndex` (a tile the map editor's terrain brush reshaped is
journalled as its old piece removed and its new one added —
`noteChunkTerrainReplaced`), chunks whose blocks changed
(`Blocks/block-chunk-revisions.ts`) are re-read into its
`SolidBlockColumnIndex` — instead of rebuilding from the whole world (25-35
ms per generated chunk in an explored world; see `server-performance`). The
client keeps its own up to date the same way as chunks stream in and out
(`game/physics/client-world-collision.ts`, synced by
`PhysicsEngineProvider.tsx` once per animation frame after a terrain or
block change: terrain pieces that arrived are added to its index and evicted
ones removed (`TerrainHeightIndex.remove`), and each chunk whose block record
changed is re-read into its `SolidBlockColumnIndex` (`setChunkBlocks` /
`removeChunk`)) — the collision object is live, handed to the engine once.
Rebuilding it from every loaded piece and block was 40-50 ms per streamed
payload at render distance 14.
What moves without a player's body — mobs, projectiles, dropped items, a
monster's line of sight — reads the same world at a single point
(`point-queries.ts`: `solidSpansAt` merges the solid spans over a point;
`isPointInsideSolid`, `floorHeightBelow` (the floor under a height),
`ceilingHeightAbove` (the room over it) and `segmentSolidEntry` (where a
path first goes into something) build on it), so they go under overhangs —
a gate's lintel, a tunnel, a bridge. Only spawning still uses the
*heightfield view* (`createWorldCollisionHeightSampler` /
`groundSamplerForGameState`: the ground at a point is the highest solid top
over it), putting what spawns on top of whatever stands there.

Most solid blocks fill their cell. A cell in a column carries its shape
(`ISolidBlockCell`: its `y` and its `boxes`, null for the whole cell, from
`Blocks/block-collision-shapes.ts`): a stair is its tread (the lower half,
all the way across) and its step (the full-height half away from its
facing). Every query reads cells through `cell-boxes.ts`, box by box, so a
stair is ground half a block up over its tread and a whole block up over
its step — and since both are within `MAX_PLAYER_STEP_UP_HEIGHT` (0.55) of
the one before, a flight is walked up (and down, planted by
`MAX_STEP_DOWN_HEIGHT`) half a block at a time. From the side, a stair's
step is a one-block wall. Each step-up is an instant snap in the physics;
the client eases it away in the drawing only (`game/hooks/step-smoothing.ts`,
see `character-and-camera`), never in the prediction.

| File | Rule |
| --- | --- |
| `body-footprint.ts` | The footprint square (inset by `FOOTPRINT_INSET` so a body flush against a face is not "in" the cell behind it); the highest terrain under it, sampled exactly at the footprint corners and every lattice line crossing (terrain tiles are chunk tiles on the lattice, flat or linear). |
| `cell-boxes.ts` | A cell's boxes against a footprint or a point: the highest top within reach (`cellTopWithinReach`), overlap with a height span (`cellOverlapsSpan`), the lowest bottom above a head (`cellBottomFrom`), the top over a point (`cellTopAtPoint`, the heightfield). |
| `body-contacts.ts` | **Footing** (`bodySupportHeight`): the highest terrain under the footprint, or block top (of a box under the footprint) within `MAX_PLAYER_STEP_UP_HEIGHT` of the feet — the body stands on a ledge while any of the footprint is over it. **Obstruction** (`isBodyObstructed`): terrain more than a step up, or any solid box overlapping the body from its footing to the top of its head. **Ceiling** (`bodyCeilingHeight`): the first box bottom a rising head meets. `overlappedBlockCells`: cells a body is already inside. |
| `sweep-body.ts` | `sweepBodyAlongAxis`: walls stand on half-lattice lines (`BLOCK_COLLISION_GRID`: whole blocks' faces on the lattice, a stair's riser across the middle of its cell, terrain cliffs on chunk borders), so the sweep tests the body just past each such line its leading edge crosses and stops it `CONTACT_SKIN` short of the first one in the way — the same resting distance at any speed, and no tunnelling however fast. A partly-solid shape's boxes must keep to that grid. |
| `move-body.ts` | `moveBodyHorizontally`: x then z (so pushing diagonally into a wall slides along it), with **corner sliding** — a body stopped by the edge of a wall within `CORNER_SLIDE_DISTANCE` (0.2) of clearing it is eased sideways (never faster than it was moving, never against deliberate strafing) so it slips into doorways and hallways. A flat wall never slides anyone. |
| `step-body-position.ts` | Across (swept), then up (ceiling clamp, `vy` zeroed), then down: footing is looked up from the pre-move feet so any fall lands on the first floor it passes; stepping up onto a ledge snaps to its top with `vy = 0` (so a jump never chains two steps into a two-block climb); `MAX_STEP_DOWN_HEIGHT` keeps walkers planted downhill. Cells the body is already inside (streamed in late, generated on top of it) are let go of, never trapping it. |
| `player-crouch.ts` | `resolvePlayerCrouch`: a player crouches while holding crouch **or while their standing box would be obstructed where they are** — so under a ceiling lower than they stand, letting go of crouch never stands them into the roof: they stay down, creeping at crouch speed and unable to sprint, until the whole body is out from under it. Stateless (movement never takes a body where it does not fit), so server and prediction agree from the position alone. `updatePlayerPosition` picks the crouched box with it; `stepPlayerMovement` (`crouchGatedInput`) makes the forced crouch a crouch in every respect. The client's `useLocalPlayerCrouchStore` follows the prediction's `isPlayerCrouching`, so the camera and animation stay down too. |
| `body-clear-height.ts` | `bodyClearHeight`: where to *put* a body (spawns, see `spawnPlayerFromSchedule`): on its footing, climbing on top of any blocks built over the spot until it fits. |

What this adds up to: a one-block ledge needs a jump (feet must clear
1 − 0.55 of it; the jump peaks at ~1.28), a flight of stairs needs none
(no slower than walking the flat), a two-block wall is out of reach,
a one-block hallway fits with 0.1 to spare each side, a tunnel needs
headroom over the character's height (or crouched height, crouching),
overhead blocks are ceilings (not pillars), and two blocks touching at a
corner cannot be squeezed between. The crouch pose takes 12–13% off a
character's height (the classic 2.81 → 2.46), so with whole-block ceilings
crouching opens a three-block tunnel only to characters standing between 3
and roughly 3.4–3.45 tall (every rig a little above its default height —
each stands under 3 at its own); no one crouches under two blocks.

Block placement keeps out of the body the same way:
`Blocks/block-body-overlap.ts` (`doesBlockCellOverlapPlayerBody`, the
server's check and the client's `local-block-edit-checks.ts`) refuses a
solid block anywhere from the feet to the top of the head (horizontally
the wider combat hitbox).

## Water and swimming (`physics/water/`)

Open water (the `heightfield` tiles' water, see `terrain`) reaches the step
through `IWorldCollision.sampleWaterLevel` — built from the same terrain
index as the ground, on the server (`ground-sampler.ts`) and the client
(`createWorldCollision`) alike, so prediction agrees. `updatePlayerPosition`
measures the body's **submersion** (`bodySubmersion`: the fraction of its
height under the surface at its centre) and decides whether it **swims**.

**Wading** (`water-movement.ts`) — a body standing on the bottom of water
shallower than it floats in:

- the target speed × `waterSpeedMultiplier` (knee-deep costs about a
  quarter, waist-deep and over `WATER_MIN_SPEED_MULTIPLIER` 0.45);
- a jump (and a sprint-jump's boost) × `waterJumpMultiplier` — wading still
  jumps freely;
- gravity through `applyWaterGravity`: `WATER_BUOYANCY` (0.82) cancels most
  of it, `WATER_VERTICAL_DRAG` drags on the rise and fall, and a body at
  least half under sinks no faster than `WATER_MAX_SINK_SPEED`.

**Swimming** (`swimming.ts`) — `resolveSwimState`: a body at least
`SWIM_ENTRY_SUBMERSION` (0.45) under, in water deeper than its float line
(what it stands on — `bodySupportHeight` — lies below `level −
SWIM_FLOAT_SUBMERSION × height`), measured as the *standing* body. A swimmer:

- floats with `SWIM_FLOAT_SUBMERSION` (0.62) of its height under — the
  waterline at the neck, under every rig's eyes (three quarters up), so it
  breathes; water shallower than that is waded through on the bottom;
- moves vertically by `swimVerticalVelocity`, no gravity: closing
  `SWIM_VERTICAL_BLEND` (0.12) of the gap per step to the speed the water
  wants — toward its float line at `SWIM_FLOAT_STIFFNESS` per unit away,
  capped at `SWIM_FLOAT_SPEED` up / `SWIM_SETTLE_SPEED` down; holding jump
  (`swimVerticalIntent` "rise") rides `SWIM_TREAD_LIFT` higher at up to
  `SWIM_RISE_SPEED`; holding crouch ("dive") sinks at `SWIM_DIVE_SPEED` —
  a swimmer never crouches (`stepPlayerMovement` resolves the crouch with
  the key let go while swimming, so only a low ceiling crouches one, and
  the crouched input never slows the swim);
- swims at `SWIM_SPEED_MULTIPLIER` (0.6) of the walking target (diving
  too), sprinting × `SPRINT_SPEED_MULTIPLIER` for its stamina like a run,
  with `SWIM_FRICTION` (4/s, scaled by the player's friction multiplier)
  on the horizontal speed, and stops dead under `STOP_SPEED` like a body on
  the ground;
- is never planted on the bottom (`stepBodyPosition` sees it off the
  ground); a plunge from a height is slowed within a couple of blocks.

**Hauling out** — `isClimbingOutOfWater`, whatever the regime: a body in
the water (feet under `SWIM_CLIMB_MAX_FEET_ABOVE_WATER` over the surface)
holding jump and pushing along its wish direction against something
(`isBodyObstructed` `SWIM_CLIMB_PROBE_DISTANCE` ahead) that a body with its
feet `SWIM_CLIMB_LEDGE_FEET_ABOVE_WATER` over the water would stand on is
hauled up at `SWIM_CLIMB_SPEED` until it steps on — banks and piers up to
about a block over the water; a two-block wall is out of reach.

`stepPlayerMovement`'s result has `swimming` (the server stores it on the
movement data and broadcasts it in `playerMoved`; the prediction engine's
`isPlayerSwimming`), which drives the client's swimming animations, stroke
splashes and the touch buttons' Swim up / Dive. Tests: `water/water.test.ts`
(wading), `water/swimming.test.ts` (the float, eyes clear, diving without
crouching, rising and treading higher, a plunge, the swim and crawl
speeds, hauling out onto a pier a block up but not two, wading out up a
shore), the server's `game-loop/SwimmingE2E.test.ts` (the lake test world
through the real loop with a client predicting beside it: wading in and
swimming out, diving and floating back, hauling out onto the pier — the
prediction exact, swimming included) and `GameTickDrowning.test.ts`.

Holding the breath and drowning are the server's (`physics/water/breath.ts`,
see `combat-and-mobs`): a swimmer at its float line breathes, a diver holds
its breath. The ice over frozen water is ground like any other —
floes too: where a frozen sea breaks up, single columns of a tile are ice
(`water.frozen_exceptions`, see `terrain`), and a point on a floe's edge
counts as ice, so a body overlapping a floe at all stands on it. The lake
test world (`TestWorlds/lake-test-world.ts`, `DEFAULT_WORLD_ID=test-lake`)
is the place to try it all: a beach, deep water and a pier.

## Status effects on movement (`physics/PlayerMovementEffects.ts`)

A player's status effects (see the `magic` skill) reach the step as an
`IPlayerMovementEffects` (`stepPlayerMovement`'s `effects`, the 8th
argument of `updatePlayerPosition`): `speed_multiplier` (haste) on top of
the Speed stat, `jump_multiplier` and `fall_gravity_multiplier`
(featherfall: gravity eased only while `vy < 0`), and `water_walking`,
which `stepPlayerMovement` applies to the world itself —
`water/water-walking.ts`' `waterWalkingCollision` makes open water's
surface terrain (so every footing, wall and step rule applies to it, a
walker steps off a beach onto the sea, and one cast under water is lifted
to the surface) and hides the water level (no submersion). The server
resolves them per player from `player_states[uid].status_effects`
(`resolvePlayerMovementEffects`); the client's prediction gets the same
through `IPhysicsEngine.setPlayerMovementEffects`
(`useSyncLocalPlayerMovementEffects`, re-applied after `addPlayer`).
`PlayerMovementEffects.test.ts` covers them.

## Tests

- `collision/BodyCollision.test.ts` — the rules in isolation (resting
  distance at any speed, no tunnelling, negative lattice lines, fast
  falls, overhead blocks, walking out of blocks, spawn placement).
- `GameState/Overhangs.test.ts` — the point queries in play: mobs,
  sight, projectiles and drops through a gate under a lintel.
- `collision/StairCollision.test.ts` — a stair's shape (every solid
  shape on the half grid, tread and step heights per facing), stepping
  onto it, its step as a wall from the ground, the riser stopping a body
  flush on the half-line, ceilings under stairs.
- **Parkour suite** — `physics/parkour/ParkourClimbing.test.ts` (ledge,
  wall, one-block risers, gap), `ParkourStairs.test.ts` (the stone stairs
  walked and sprinted up and walked down, planted on a half-block every
  step; jumped up; a step's side as a wall), `ParkourPassages.test.ts` (hallway, tunnel, corner
  squeeze, beam) and `ParkourCrouching.test.ts` (too-tall characters
  crouch-walking the tunnel and under the beam, held in the crouch after
  letting go until out, crouch speed, no sprint, crouched head bumps) run
  `tests/parkour-runner.ts`, which steps `stepPlayerMovement` and checks
  after every step, independently of the collision code, that the body —
  crouched or standing as the step ran — is inside no block
  (`violations`, measuring each block by its shape's boxes —
  `blockOverlapDepth`); `runner.crouching()` is the step's crouch.
- `Structures/castle/castle-stairs-walk.test.ts` — an abandoned castle's
  gate stairs and wall-walk flights walked, not jumped.
- `packages/lorahworld-game-server/src/game-loop/ParkourE2E.test.ts` — the same
  course through the real game loop with a client `PhysicsEngine` beside
  it: asserts outcomes, no overlap, and prediction equal to the server —
  position and crouch — (so a missing `setPlayerCollisionBody` or world
  rebuild fails loudly), including a crouch held down by the tunnel roof
  and the stone stairs walked up.
- `packages/lorahworld-game-server/src/game-loop/SprintThroughWorldE2E.test.ts` —
  sprinting through a generated `biome_v2` world (hills, forest) through
  the real game loop (`src/tests/sprint-session/`: a steering bot holds
  sprint and forward, hopping and turning when stopped; stamina runs dry
  and recovers), with a client beside it that collides only with the
  chunks streamed to it (`streamed-world.ts`) and reconciles to every
  broadcast: prediction exact in position and stamina, the ground within
  the push radius always streamed, crossings sending only the column
  entering range. `bun run perf:sprint` profiles the same run (see
  `server-performance`).
- `updatePlayerPosition*.test.ts` — speed, friction, sprint, crouch,
  terrain (ramps, cliffs, step-down).

## The parkour test world

`TestWorlds/parkour-test-world.ts` (`test-parkour`, flat grass, no mobs)
builds the course from `TestWorlds/parkour-course-layout.ts`:
`parkourCourseLayout()` returns each station's cells, block type, optional
`stairs` (a flight of one stair type, all facing one way — the
`stone_stairs` station's, on brick supports), start position and key
coordinates, in lanes running east from `PARKOUR_COURSE_START_X` (clear of
the random spawn area); `parkourStationBlocks(station)` is every block a
station is built of. Walk it yourself with `DEFAULT_WORLD_ID=test-parkour`.

**Adding a station:** add its entry (own lane, cells, the numbers a test
needs) to `IParkourCourseLayout` / `parkourCourseLayout()` — the generator,
the runner and `TestWorlds.test.ts` pick up every station's blocks through
`parkourStationBlocks` — then add its tests to the parkour suite (always
asserting `runner.violations` is empty).

## Changing the rules

Any change here must keep server and prediction identical: run the
common physics + parkour tests, `GameState/PlayerInputQueue.test.ts`,
`GameState/SprintStamina.test.ts` and the server's `ParkourE2E.test.ts` /
`TestWorldsE2E.test.ts`. A new per-player input to the step (like the
body) needs a setter on `IPhysicsEngine`, a client sync hook
(`game/hooks/useSyncLocalPlayer*.ts`, re-applied after `addPlayer` in
`useHandlePlayerMovedEvent`) and the server side in `updatePlayerPositions`.
