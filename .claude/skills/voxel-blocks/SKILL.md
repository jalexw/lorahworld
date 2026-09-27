---
name: voxel-blocks
description: Lorahworld's voxel building layer — the block type registry (cube / cross / rock_pile / bush / berry_bush / campfire shapes, solid flag, PORTAL, CAMPFIRE, WIZARD_TOTEM), the per-world block record, block collision folded into the shared heightfield physics, block raycasting, block hardness and materials, tool mining speeds, the placeBlock / startBreakingBlock / stopBreakingBlock wire flow and server-side validation, the server-timed hold-to-mine break with its crack overlay, block edit persistence, the client's instanced block rendering, the placement preview, and optimistic local edits. Use when the user mentions blocks, voxels, placing or breaking, mining, hardness, cracks or the breaking animation, tools or an axe, a block type, block collision, instanced meshes, ground decorations (tall grass, flowers, stones, bushes, berry bushes), or portals as blocks.
---

# Voxel blocks

Shared code: `packages/lorahworld-common/src/Blocks/` (`@lorahworld/common/Blocks`).

| File | Role |
| --- | --- |
| `BlockType.ts` | The registry: `BLOCK_TYPES` (`DIRT`, `SAND`, `STONE`, `WOOD_LOG`, `LEAVES`, `PORTAL`, `TALL_GRASS`, `STONES`, `BUSH`, `BERRY_BUSH`, the flowers, and the climate blocks `SNOW`, `ICE`, `GRAVEL`, `CACTUS` — solid cubes — `DEAD_BUSH`, a `cross` sprite, the logs of the climate trees `PINE_LOG`, `ACACIA_LOG`, `JUNGLE_LOG`, `CHERRY_LOG`, the dead forest's grey `DEAD_LOG` and the white `BIRCH_LOG` beside the oak's `WOOD_LOG`, and their canopies, grouped like the flowers in `leaf-block-types.ts`, the boulder rock `MOSSY_STONE` and `SANDSTONE` (solid stone cubes; sandstone softer), the woodland undergrowth `FERN` and `MUSHROOM` (grouped in `undergrowth-block-types.ts`), and the structure blocks `CAMPFIRE` — shape `campfire`, non-solid so you walk through the flames — and `WIZARD_TOTEM`, a solid rune-carved stone cube; see `world-structures`), `BLOCK_TYPE_DEFINITIONS` with a `solid` flag, a `shape` (`cube`, `cross` for crossed sprite planes, `rock_pile`, `bush`, `berry_bush` — the same shrub studded with berries — `campfire`: crossed logs and flames in a ring of stones), a `material` (`BLOCK_MATERIALS`: `earth`, `stone`, `wood`, `foliage` — what tools speed up), a `hardness` (bare-hand seconds to break; `0` = instant, the decorations) and an optional `display_scale` (`getBlockDisplayScale`, default `DEFAULT_BLOCK_DISPLAY_SCALE` = 1): a uniform multiplier the client draws the type's instances at, about the same anchor, so a shape authored to fit its cell can be shown larger — the bushes use `BUSH_DISPLAY_SCALE` (1.6). Presentation only: the block still occupies one cell for collision, targeting, breaking and persistence, so reserve it for non-solid decorations whose foliage may spill into neighbouring cells. Every non-cubic shape is non-solid. |
| `leaf-block-types.ts` | The leaves, grouped: `LEAF_BLOCK_TYPES` (`LEAVES` the oak's, `PINE_LEAVES`, `ACACIA_LEAVES`, `JUNGLE_LEAVES`, `CHERRY_LEAVES` the pink blossom, `BIRCH_LEAVES`), `isLeafBlockType`, `LEAF_BLOCK_HARDNESS` and their definitions (all non-solid `cube`s of `foliage`) spread into `BLOCK_TYPE_DEFINITIONS`. Every leaf drops its item plus, a quarter of the time, a `tree_stick` (`block-drops.ts`); the client draws all of them translucent (`LEAVES_OPACITY`) from a `leafRecipe` each in `block-face-textures.ts`. |
| `flower-block-types.ts` | The flowers, grouped: `FLOWER_BLOCK_TYPES` (`FLOWER` the wildflower, `ROSE`, `TULIP`, `SUNFLOWER`, `DAISY`, `BLUEBELL`), `isFlowerBlockType`, and their definitions (all `cross`, non-solid, `foliage`, hardness `0`) spread into `BLOCK_TYPE_DEFINITIONS`. Their items live in `../Inventory/flower-item-types.ts` (spread into `ITEM_TYPES`) and their sprites in the client's `textures/flower-sprites.ts`. |
| `undergrowth-block-types.ts` | The woodland undergrowth, grouped like the flowers: `UNDERGROWTH_BLOCK_TYPES` (`FERN`, `MUSHROOM`), `isUndergrowthBlockType`, and their definitions (all `cross`, non-solid, `foliage`, hardness `0`) spread into `BLOCK_TYPE_DEFINITIONS`. Their items live in `../Inventory/undergrowth-item-types.ts` and their sprites in the client's `textures/undergrowth-sprites.ts` (the mushroom has a red and a brown look). |
| `BlockBreaking.ts` | The server's per-player in-progress break record (`block_breaking` in the game state: cell, hotbar slot mined with, `progress_ticks`). |
| `../Inventory/block-breaking.ts` | `getBlockBreakSeconds(block_type, item_type_id \| null)` / `getBlockBreakTicks(..., tickrate)`: hardness divided by the held item's `mining_speed` for the block's material (1 for a bare hand or a material the item does not list). Both sides use it — the server to time the break, the client to pace the cracks. |
| `Block.ts` | A block definition: lattice cell `(x, y, z)` (spanning `[x, x+1)` per axis, independent of the terrain surface), type, `placed_by_uid`, and `portal_destination` (valid only on PORTAL). |
| `WorldBlockData.ts` | Per-world record in the game state beside the terrain: cell-keyed blocks + chunk index + a monotonic `revision` the ground-sampler caches invalidate on. |
| `block-collision.ts` | `createWorldGroundHeightSampler` folds solid blocks into the heightfield: the top of the tallest solid block in a column becomes ground, identically in server simulation, client prediction, mob AI and projectile sweeps. Non-solid blocks (leaves, decorations, PORTAL) never collide. |
| `block-raycast.ts` | Ray-marches an aim ray against blocks and the terrain surface for place/break targeting. |
| `BlockEditLogEntry.ts` | The edit log the builder drains per tick: `blockPlaced` / `blockBroken` (persisted, `TPersistedBlockEdit`) plus `blockBreakingStarted` / `blockBreakingStopped` (broadcast only; `isPersistedBlockEdit` narrows). |
| `../GameState/simulation/apply-block-edit.ts` | Resolves `placeBlock` / `startBreakingBlock` / `stopBreakingBlock` and the per-tick `advanceBlockBreaking`: reach (`isBlockCellWithinInteractionReach`), cell occupancy, world-y bounds, no burying below the terrain, no placing a solid block through a player, and (for placement) that the named `inventory_slot` holds an item whose `use_action` places that block type — taking one from the stack on success. A completed break rolls the drop table (see `inventory-and-items`). |
| `../Inventory/block-drops.ts` | Drop tables (fixed or `[min, max]` quantities; `BLOCK_DROP_REPLACEMENTS` names the blocks that drop a *different* block item back — a berry bush drops berries plus the bare bush). |

Tests: `GameState/BlockEdits.test.ts`, `Inventory/block-breaking.test.ts`, `apps/lorahworld-server/src/game-loop/GameTickBlocks.test.ts`. Test helpers `tests/mineBlock.ts` (builder) and the server's `tests/mineBlockThroughTicks.ts` (whole ticks) break a block the way a held button does.

## Hardness and breaking

Breaking takes time, Minecraft-style, and the server is the clock:

1. Holding left click sends `startBreakingBlock` (cell + equipped hotbar slot). The server validates the actor and the cell, then either breaks a zero-hardness block on the spot or records `block_breaking[uid] = { position, inventory_slot, progress_ticks: 0 }` and logs `blockBreakingStarted` with the break time in seconds. A player breaks one block at a time: a new start replaces (and announces the stop of) the old one.
2. Every tick, `advanceBlockBreaking` (called in `simulate.ts` right after `updatePlayerPositions`) re-validates each break — alive, still within reach, block still there — banks one tick, re-reads the item in the slot (a swap mid-break changes the pace from then on) and, once `progress_ticks` reaches `getBlockBreakTicks`, removes the block exactly like an instant break: `blockBroken` + drops. A failed validation abandons the break with `blockBreakingStopped`; so does `stopBreakingBlock` (button released, crosshair moved) and leaving the world.
3. `game-tick.ts` merges the input pass's edits with the simulation's (`ISimulateResult.blockEdits`) for the broadcast, and hands only the persisted kinds to `onBlockEditsApplied`.

Tools: an item's optional `mining_speed` (`Partial<Record<BlockMaterial, number>>`, e.g. the `stone_axe` is 4× on wood, 2× on foliage) divides the block's hardness. A bare hand is the baseline for every material — there is no "wrong tool can't break it" rule.

Tuning is all in `BlockType.ts` (hardness, material) and the item registry (mining speeds); the wiki's item entries show hardness, material, the best tools per block and each tool's speeds (`components/docs/item-wiki-stats.ts`).

## Wire flow

`placeBlock` / `startBreakingBlock` / `stopBreakingBlock` are discrete inputs
like combat actions (see the `socket-events` skill): validated and
uid-stamped in `socket-handlers/world-inputs/*` / `WorldManager`, queued into
the game loop, resolved by the builder, and the drained edit log becomes
`blockPlaced` / `blockBroken` / `blockBreakingStarted` /
`blockBreakingStopped` events plus (placements and breaks only)
`onBlockEditsApplied` → the world's persistence queue (`world_blocks` upsert
on place, delete on break).
Chunk streaming sends each chunk's blocks with its terrain in `terrainLoaded`.
Generated tree/decoration blocks are breakable like player-placed ones.

A PORTAL placement additionally carries `portal_destination`; the socket
layer checks the destination world exists and is not the current world
before forwarding (`world/WorldSwapController.ts`). Portal contact and world
swapping are covered by the `worlds-and-admin` skill.

## Client (`apps/lorahworld-client/src/game/world/blocks/`)

| File | Role |
| --- | --- |
| `../../stores/useBlocksStore.ts` | Cell-keyed store with **optimistic** local edits: the place (immediately) / break (when the local break timer runs out) shows with a pending edit that the confirming `blockPlaced`/`blockBroken` settles, or that rolls back after `PENDING_BLOCK_EDIT_TTL_MS`. Chunk snapshots never overwrite a cell with an edit in flight. `hasPendingBlockBreak()` is what keeps the mining loop from starting the next block before the last is confirmed. |
| `../../stores/useBlockBreakingStore.ts` | uid → the block that player is breaking (`position`, `started_at_ms`, `duration_ms`); pure `blockBreakingProgress` / `crackStageForProgress` (`BLOCK_CRACK_STAGE_COUNT` = 10 stages). The local player's entry is written by the mining controller; others' come from `hooks/useHandleBlockBreakingEvents.ts` (`blockBreakingStarted` / `blockBreakingStopped`, `blockBroken` clears the cell, `playerLeft` clears the player). |
| `BlockBreakingOverlay.tsx` | The Minecraft-style crack animation: one translucent shell cube per breaking entry (scaled a hair over the block, polygon-offset over its faces), its texture swapped through the destroy stages on the frame loop. Textures come from `../textures/crack-textures.ts` (a deterministic recipe: fissures radiating from the face centre, revealed further per stage, branches from the halfway stage; unit-tested to only ever grow) via `getCrackStageTexture`. |
| `BlocksRenderer.tsx` | One `InstancedMesh` per block type *variant*; instance buffers grow in allocation steps, matrices written in a layout effect so growth never flashes. Each mesh is memoized on its group object, and `block-instance-groups.ts` (pure) hands back the *previous* group object while a group's blocks are unchanged — so placing or breaking one block rewrites that type's buffer only, not every instance in the loaded world. The same module caches each block definition's placement (`blockInstancePlacementOf`, a `WeakMap` — definitions are immutable in the store). |
| `block-instance-mesh.ts` | Writes instance matrices and recomputes the mesh bounding sphere (three.js computes it lazily once and never refreshes, so without this later chunks were frustum-culled with the first). |
| `block-appearance.ts`, `block-colors.ts` | Shared geometry per shape and per-type materials: `createBlockMaterial` returns a `BlockMaterial` — one `MeshStandardMaterial`, or for cubes whose faces differ an array of six in `BoxGeometry` group order (+x, -x, +y, -y, +z, -z) sharing one side instance, released with `disposeBlockMaterial` (textured cube faces from the recipes in `textures/block-face-textures.ts` — ice a little translucent and glossy — alpha-tested plant sprites via `texture-factory.ts`'s `getCrossSpriteTexture(block_type, variant)`: the grass tuft and dead bush from `pixel-textures.ts`, the flowers from `textures/flower-sprites.ts` — flat grey stones, vertex-coloured bushes — foliage lumps merged with red berry lumps for `berry_bush`, so one instanced draw carries both colours — and the campfire: vertex-coloured logs and stones in one geometry group and the flames in a second (`CAMPFIRE_FLAME_GROUP`) with its own emissive material, so a material *array* on one instanced mesh draws a whole camp; the wizard totem's face texture doubles as its emissive map so the runes glow). `block-appearance.test.ts` pins every standing shape inside its cell. |
| `../textures/undergrowth-sprites.ts` | `UNDERGROWTH_SPRITES`: the fern and the mushroom (looks `red` / `brown`), the same looks-per-type shape as the flowers; `getUndergrowthBlockVariantCount` / `renderUndergrowthBlockSprite` feed the renderer, the texture factory and the icon script. |
| `../textures/flower-sprites.ts` | `FLOWER_SPRITES`: one 16×16 sprite recipe per flower block type, each with one or more named *looks* (the wildflower's four petal colours, the tulip's three; the rest a single look). `getFlowerBlockVariantCount` / `renderFlowerBlockSprite(block_type, variant)` are what the renderer, the texture factory and the icon script use. `sprite-raster.ts` holds the shared `rasterizeSprite`. |
| `block-instance-placement.ts` | Pure per-instance transform: cubes fill the cell; plants/stones/bushes stand on the cell floor with yaw, size and (flowers with several looks) the variant hashed from the cell. The scale is the type's `display_scale` times the per-cell variation (`DECORATION_MIN_SCALE`..`DECORATION_MAX_SCALE`), so an enlarged bush still stands on its floor. The held miniature (`BlockItemModel`) and the placement ghost ignore `display_scale`. |
| `aimed-block-target.ts` | Targets along the camera's sight line through the crosshair (marched from the character's side forward, so cells behind the player are never hit; clamped by the server's reach rule). Shared with `BlockPlacementPreview.tsx` (ghost/outline shown while a block item is held). |
| `local-block-edit-checks.ts` | Mirrors the server's "no solid block through yourself" check so doomed placements are skipped rather than flashed. |
| `CampfireLights.tsx`, `campfire-lights.ts` | A flickering `PooledPointLight` over each of the nearest `MAX_CAMPFIRE_LIGHTS` campfire blocks (pure selection + flicker curve, unit tested); the scene's point light pool lends real lights to the nearest of them (see `client-performance`, "Shader compiles"); mounted by `WorldRenderer`. |
| `../../items/BlockItemModel.tsx` | Held/dropped miniature of a block using the same geometry and material. |
| `../../hooks/useHandleBlockUpdateEvents.ts` | Applies `blockPlaced`/`blockBroken` events. |
| `../../controls/block-mining-controller.ts` | Hold-to-mine. While the left button is held, a frame loop keeps the break pointed at the block under the crosshair: a new target (or a hotbar change) sends `startBreakingBlock` and starts the local cracks paced by `getBlockBreakSeconds`; looking away / menus / pointer unlock / death / release sends `stopBreakingBlock`; each `MINING_SWING_INTERVAL_MS` plays the arm swing and the `mine_block` knock; when the local timer completes the block is broken optimistically and the loop waits for the server's `blockBroken` before starting the next block (the server breaks one block per player at a time, so an early start would replace an unfinished break). |

Controls (`game/controls/useCombatControls.ts`): with a block item equipped,
holding left click breaks the aimed block and right click places the held
one (Minecraft convention); with anything that is not a weapon or spell
focus (food, an inert item, or an empty hand) left click mines. `canItemMine`
is the rule: a melee weapon that is also a tool (it has `mining_speed`, e.g.
the axe) mines when the crosshair is on a block and swings otherwise; a
plain weapon (the stick) always swings. Right click with food eats it (see
`inventory-and-items`). Block edits trigger the `attacking` one-shot
animation in both views.

## Adding a block type

1. Add the id to `BLOCK_TYPES` and its definition (`solid`, `shape`, `material`, `hardness`, and `display_scale` if it should be drawn larger than its shape's authored geometry) in `BlockType.ts`. The wiki shows a "Display size" row for any type whose scale is not 1.
2. Give it a texture/sprite recipe: a cube goes in `BLOCK_FACE_TEXTURE_RECIPES` (`game/world/textures/block-face-textures.ts`) as one `ISurfaceTextureRecipe` for all faces or a `{ side, top, bottom? }` set when its faces differ — a log is `logRecipes(...)`: bark stripes on the sides, the `rings` layer (growth rings inside a bark `rim`) on the ends; the cactus top is its flesh ringed by skin; sandstone's sides use the `strata` layer (horizontal beds) — and a `cross` sprite in `pixel-textures.ts` gets a case in `texture-factory.ts`'s `getCrossSpriteTexture` and a colour in `block-colors.ts`; a new *shape* also needs a geometry case in `block-appearance.ts` (keep it inside the unit cell, standing on y = 0) and labels in `components/docs/item-wiki-stats.ts`. Register its icon in `scripts/render-item-icons.ts` (a sprite as itself, a textured cube via `blockFaceIcon`) and re-run it.

**A new undergrowth plant** (a fern-like `cross` sprite with one or more looks) follows the flower recipe with the undergrowth modules: `undergrowth-block-types.ts`, `undergrowth-item-types.ts` and `textures/undergrowth-sprites.ts`.

**A new flower** is shorter: add the id to `BLOCK_TYPES`, to `FLOWER_BLOCK_TYPES` with a definition in `flower-block-types.ts`, an item id in `ItemTypeId.ts` plus `FLOWER_ITEM_TYPE_IDS` / `FLOWER_ITEM_TYPES` in `flower-item-types.ts`, a drop entry in `block-drops.ts`, a colour in `block-colors.ts`, a `BlockItemModel` line in `HeldItemModel.tsx`, and a sprite recipe registered in `FLOWER_SPRITES` (`textures/flower-sprites.ts`; give it several `variants` for per-cell colour variation). Then re-run `scripts/render-item-icons.ts` (every flower item's icon is its first look) and, if it should grow wild, extend `DecorationBlockType`, `BIOME_DECORATION_COUNTS` and the *end* of `DECORATION_ORDER` in the `biome_v1` generator.
3. Add the item that places it (`ItemTypeId` + registry entry with `use_action: { kind: "place_block", block_type }`) and its drop table entry in `block-drops.ts` — see the `inventory-and-items` skill.
4. If a generator should emit it, extend `generateChunkBlocks` / `planChunkDecorations` in the `biome_v1` generator (see the `terrain` skill).
5. Rebuild the common package and run `BlockEdits.test.ts`, `block-breaking.test.ts`, `GameTickBlocks.test.ts` and the client block tests.
