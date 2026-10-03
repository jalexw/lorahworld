---
name: movement-physics
description: Lorahworld's player movement physics — the fixed-step movement model (updatePlayerPosition, stepPlayerMovement), the player collision body (a box as tall as the character — shorter while crouching — PLAYER_COLLISION_RADIUS wide) and how it meets the world (terrain heightfield + solid blocks as 3D cells: footing, walls swept on lattice lines, ceilings, corner sliding, walking out of blocks, spawn placement, crouching under low ceilings and being held in a crouch by them), the client prediction engine (PhysicsEngine, reconcile, setWorldCollision / setPlayerCollisionBody) and the server's sub-stepped simulation, and the parkour test world and suites. Use when the user mentions movement, physics, collision, clipping or walking through walls, getting stuck, jumping onto ledges, hallways, tunnels, ceilings, head bumps, crouch-walking or being unable to stand up, step-up / step-down, the player body or hitbox for movement, prediction mismatches or rubber-banding, the parkour course, or adding a parkour station.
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
| `stepPlayerMovement.ts` | The step *with* sprint stamina and the crouch; opts `{ world, body, movementSpeedMultiplier, friction, maxStamina }`; the result's `crouching` is the crouch the step ran with (held or held down), which the server stores on the movement data and broadcasts in `playerMoved`. The server (`GameState/game-state-builder.ts` → `updatePlayerPositions`, 1–2 sub-steps per 40 Hz tick) and the prediction (`PlayerPhysicsState.ts`) both call it. |
| `PhysicsEngine.ts` / `IPhysicsEngine.ts` | Client prediction: buffered inputs, `reconcile`, interpolation. `setWorldCollision(world \| null)`, `setPlayerCollisionBody(uid, body)` (+ speed / friction / stamina setters) must mirror what the server simulates; `isPlayerCrouching(uid)` is the latest step's crouch. |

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
`TerrainHeightIndex`, chunks whose blocks changed
(`Blocks/block-chunk-revisions.ts`) are re-read into its
`SolidBlockColumnIndex` — instead of rebuilding from the whole world (25-35
ms per generated chunk in an explored world; see `server-performance`). The
client rebuilds it on terrain/block changes (`game/physics/PhysicsEngineProvider.tsx`).
Mobs, projectiles, dropped items and spawn heights still use the
*heightfield view* of the same data (`createWorldCollisionHeightSampler` /
`groundSamplerForGameState`: a column's ground is its highest solid top).

| File | Rule |
| --- | --- |
| `body-footprint.ts` | The footprint square (inset by `FOOTPRINT_INSET` so a body flush against a face is not "in" the cell behind it); the highest terrain under it, sampled exactly at the footprint corners and every lattice line crossing (terrain tiles are chunk tiles on the lattice, flat or linear). |
| `body-contacts.ts` | **Footing** (`bodySupportHeight`): the highest terrain under the footprint, or block top within `MAX_PLAYER_STEP_UP_HEIGHT` of the feet — the body stands on a ledge while any of the footprint is over it. **Obstruction** (`isBodyObstructed`): terrain more than a step up, or any solid cell overlapping the body from its footing to the top of its head. **Ceiling** (`bodyCeilingHeight`): the first cell bottom a rising head meets. `overlappedBlockCells`: cells a body is already inside. |
| `sweep-body.ts` | `sweepBodyAlongAxis`: walls stand on lattice lines, so the sweep tests the body just past each line its leading edge crosses and stops it `CONTACT_SKIN` short of the first one in the way — the same resting distance at any speed, and no tunnelling however fast. |
| `move-body.ts` | `moveBodyHorizontally`: x then z (so pushing diagonally into a wall slides along it), with **corner sliding** — a body stopped by the edge of a wall within `CORNER_SLIDE_DISTANCE` (0.2) of clearing it is eased sideways (never faster than it was moving, never against deliberate strafing) so it slips into doorways and hallways. A flat wall never slides anyone. |
| `step-body-position.ts` | Across (swept), then up (ceiling clamp, `vy` zeroed), then down: footing is looked up from the pre-move feet so any fall lands on the first floor it passes; stepping up onto a ledge snaps to its top with `vy = 0` (so a jump never chains two steps into a two-block climb); `MAX_STEP_DOWN_HEIGHT` keeps walkers planted downhill. Cells the body is already inside (streamed in late, generated on top of it) are let go of, never trapping it. |
| `player-crouch.ts` | `resolvePlayerCrouch`: a player crouches while holding crouch **or while their standing box would be obstructed where they are** — so under a ceiling lower than they stand, letting go of crouch never stands them into the roof: they stay down, creeping at crouch speed and unable to sprint, until the whole body is out from under it. Stateless (movement never takes a body where it does not fit), so server and prediction agree from the position alone. `updatePlayerPosition` picks the crouched box with it; `stepPlayerMovement` (`crouchGatedInput`) makes the forced crouch a crouch in every respect. The client's `useLocalPlayerCrouchStore` follows the prediction's `isPlayerCrouching`, so the camera and animation stay down too. |
| `body-clear-height.ts` | `bodyClearHeight`: where to *put* a body (spawns, see `spawnPlayerFromSchedule`): on its footing, climbing on top of any blocks built over the spot until it fits. |

What this adds up to: a one-block ledge needs a jump (feet must clear
1 − 0.55 of it; the jump peaks at ~1.28), a two-block wall is out of reach,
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

## Tests

- `collision/BodyCollision.test.ts` — the rules in isolation (resting
  distance at any speed, no tunnelling, negative lattice lines, fast
  falls, overhead blocks, walking out of blocks, spawn placement).
- **Parkour suite** — `physics/parkour/ParkourClimbing.test.ts` (ledge,
  wall, stairs, gap), `ParkourPassages.test.ts` (hallway, tunnel, corner
  squeeze, beam) and `ParkourCrouching.test.ts` (too-tall characters
  crouch-walking the tunnel and under the beam, held in the crouch after
  letting go until out, crouch speed, no sprint, crouched head bumps) run
  `tests/parkour-runner.ts`, which steps `stepPlayerMovement` and checks
  after every step, independently of the collision code, that the body —
  crouched or standing as the step ran — is inside no block
  (`violations`); `runner.crouching()` is the step's crouch.
- `apps/lorahworld-server/src/game-loop/ParkourE2E.test.ts` — the same
  course through the real game loop with a client `PhysicsEngine` beside
  it: asserts outcomes, no overlap, and prediction equal to the server —
  position and crouch — (so a missing `setPlayerCollisionBody` or world
  rebuild fails loudly), including a crouch held down by the tunnel roof.
- `updatePlayerPosition*.test.ts` — speed, friction, sprint, crouch,
  terrain (ramps, cliffs, step-down).

## The parkour test world

`TestWorlds/parkour-test-world.ts` (`test-parkour`, flat grass, no mobs)
builds the course from `TestWorlds/parkour-course-layout.ts`:
`parkourCourseLayout()` returns each station's cells, block type, start
position and key coordinates, in lanes running east from
`PARKOUR_COURSE_START_X` (clear of the random spawn area). Walk it yourself
with `DEFAULT_WORLD_ID=test-parkour`.

**Adding a station:** add its entry (own lane, cells, the numbers a test
needs) to `IParkourCourseLayout` / `parkourCourseLayout()` — the generator
and `TestWorlds.test.ts` pick up every station's cells — then add its tests
to the parkour suite (always asserting `runner.violations` is empty).

## Changing the rules

Any change here must keep server and prediction identical: run the
common physics + parkour tests, `GameState/PlayerInputQueue.test.ts`,
`GameState/SprintStamina.test.ts` and the server's `ParkourE2E.test.ts` /
`TestWorldsE2E.test.ts`. A new per-player input to the step (like the
body) needs a setter on `IPhysicsEngine`, a client sync hook
(`game/hooks/useSyncLocalPlayer*.ts`, re-applied after `addPlayer` in
`useHandlePlayerMovedEvent`) and the server side in `updatePlayerPositions`.
