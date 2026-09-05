---
name: voxel-blocks
description: Lorahworld's voxel building layer — the block type registry (cube / cross / rock_pile / bush / berry_bush shapes, solid flag, PORTAL), the per-world block record, block collision folded into the shared heightfield physics, block raycasting, the placeBlock/breakBlock wire flow and server-side validation, block edit persistence, the client's instanced block rendering, the placement preview, and optimistic local edits. Use when the user mentions blocks, voxels, placing or breaking, mining, a block type, block collision, instanced meshes, ground decorations (tall grass, flowers, stones, bushes, berry bushes), or portals as blocks.
---

# Voxel blocks

Shared code: `packages/lorahworld-common/src/Blocks/` (`@lorahworld/common/Blocks`).

| File | Role |
| --- | --- |
| `BlockType.ts` | The registry: `BLOCK_TYPES` (`DIRT`, `SAND`, `STONE`, `WOOD_LOG`, `LEAVES`, `PORTAL`, `TALL_GRASS`, `FLOWER`, `STONES`, `BUSH`, `BERRY_BUSH`), `BLOCK_TYPE_DEFINITIONS` with a `solid` flag and a `shape` (`cube`, `cross` for crossed sprite planes, `rock_pile`, `bush`, `berry_bush` — the same shrub studded with berries). Every non-cubic shape is non-solid. |
| `Block.ts` | A block definition: lattice cell `(x, y, z)` (spanning `[x, x+1)` per axis, independent of the terrain surface), type, `placed_by_uid`, and `portal_destination` (valid only on PORTAL). |
| `WorldBlockData.ts` | Per-world record in the game state beside the terrain: cell-keyed blocks + chunk index + a monotonic `revision` the ground-sampler caches invalidate on. |
| `block-collision.ts` | `createWorldGroundHeightSampler` folds solid blocks into the heightfield: the top of the tallest solid block in a column becomes ground, identically in server simulation, client prediction, mob AI and projectile sweeps. Non-solid blocks (leaves, decorations, PORTAL) never collide. |
| `block-raycast.ts` | Ray-marches an aim ray against blocks and the terrain surface for place/break targeting. |
| `BlockEditLogEntry.ts` | The edit log the builder drains per tick. |
| `../GameState/simulation/apply-block-edit.ts` | Resolves `placeBlock`/`breakBlock`: reach (`isBlockCellWithinInteractionReach`), cell occupancy, world-y bounds, no burying below the terrain, no placing a solid block through a player, and (for placement) that the named `inventory_slot` holds an item whose `use_action` places that block type — taking one from the stack on success. Breaking rolls the drop table (see `inventory-and-items`). |
| `../Inventory/block-drops.ts` | Drop tables (fixed or `[min, max]` quantities; `BLOCK_DROP_REPLACEMENTS` names the blocks that drop a *different* block item back — a berry bush drops berries plus the bare bush). |

Tests: `GameState/BlockEdits.test.ts`, `apps/lorahworld-server/src/game-loop/GameTickBlocks.test.ts`.

## Wire flow

`placeBlock` / `breakBlock` are discrete inputs like combat actions (see the
`socket-events` skill): validated and uid-stamped in
`setup-connection-handlers.ts` / `WorldManager`, queued into the game loop,
resolved by the builder, and the drained edit log becomes
`blockPlaced` / `blockBroken` events plus `onBlockEditsApplied` → the
world's persistence queue (`world_blocks` upsert on place, delete on break).
Chunk streaming sends each chunk's blocks with its terrain in `terrainLoaded`.
Generated tree/decoration blocks are breakable like player-placed ones.

A PORTAL placement additionally carries `portal_destination`; the socket
layer checks the destination world exists and is not the current world
before forwarding (`world/WorldSwapController.ts`). Portal contact and world
swapping are covered by the `worlds-and-admin` skill.

## Client (`apps/lorahworld-client/src/game/world/blocks/`)

| File | Role |
| --- | --- |
| `../../stores/useBlocksStore.ts` | Cell-keyed store with **optimistic** local edits: the place/break shows immediately with a pending edit that the confirming `blockPlaced`/`blockBroken` settles, or that rolls back after `PENDING_BLOCK_EDIT_TTL_MS`. Chunk snapshots never overwrite a cell with an edit in flight. |
| `BlocksRenderer.tsx` | One `InstancedMesh` per block type *variant*; instance buffers grow in allocation steps, matrices written in a layout effect so growth never flashes. |
| `block-instance-mesh.ts` | Writes instance matrices and recomputes the mesh bounding sphere (three.js computes it lazily once and never refreshes, so without this later chunks were frustum-culled with the first). |
| `block-appearance.ts`, `block-colors.ts` | Shared geometry per shape and per-type materials (textured cube faces from the terrain texture recipes, alpha-tested plant sprites, flat grey stones, vertex-coloured bushes — foliage lumps merged with red berry lumps for `berry_bush`, so one instanced draw carries both colours). `block-appearance.test.ts` pins every standing shape inside its cell. |
| `block-instance-placement.ts` | Pure per-instance transform: cubes fill the cell; plants/stones/bushes stand on the cell floor with yaw, size and (flowers) petal colour hashed from the cell. |
| `aimed-block-target.ts` | Targets along the camera's sight line through the crosshair (marched from the character's side forward, so cells behind the player are never hit; clamped by the server's reach rule). Shared with `BlockPlacementPreview.tsx` (ghost/outline shown while a block item is held). |
| `local-block-edit-checks.ts` | Mirrors the server's "no solid block through yourself" check so doomed placements are skipped rather than flashed. |
| `../../items/BlockItemModel.tsx` | Held/dropped miniature of a block using the same geometry and material. |
| `../../hooks/useHandleBlockUpdateEvents.ts` | Applies `blockPlaced`/`blockBroken` events. |

Controls (`game/controls/useCombatControls.ts`): with a block item equipped,
left click breaks the aimed block and right click places the held one
(Minecraft convention); with anything that is not a weapon or spell focus
(food, an inert item, or an empty hand) left click mines. Right click with
food eats it (see `inventory-and-items`). Block edits trigger the
`attacking` one-shot animation in both views.

## Adding a block type

1. Add the id to `BLOCK_TYPES` and its definition (`solid`, `shape`) in `BlockType.ts`.
2. Give it a texture/sprite recipe in `game/world/textures/pixel-textures.ts` and a material case in `block-appearance.ts` (and a colour in `block-colors.ts` if flat-shaded); a new *shape* also needs a geometry case there (keep it inside the unit cell, standing on y = 0) and labels in `components/docs/item-wiki-stats.ts`. Re-run `scripts/render-item-icons.ts` if it has a sprite icon.
3. Add the item that places it (`ItemTypeId` + registry entry with `use_action: { kind: "place_block", block_type }`) and its drop table entry in `block-drops.ts` — see the `inventory-and-items` skill.
4. If a generator should emit it, extend `generateChunkBlocks` / `planChunkDecorations` in the `biome_v1` generator (see the `terrain` skill).
5. Rebuild the common package and run `BlockEdits.test.ts`, `GameTickBlocks.test.ts` and the client block tests.
