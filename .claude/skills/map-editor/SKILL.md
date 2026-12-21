---
name: map-editor
description: Lorahworld's map editor — the admin-only `map-editor` game mode (no-clip flight, untouched and unharmed, the `edits_map` and `admin_only` flags), its block hands (any palette block placed without carrying it, any block broken at once, at the 32-block map editor reach, whatever the world's building setting), the prefab registry (the village's voxel models — the cottage, log cabin, two-storey stone house, barn, water well, watchtower, animal pen and wheat field, the thatched cottage, two-storey brick house and tavern, the village fountain, market stall, windmill, chapel, apiary and gazebo, and the cottage garden; the town's townhouse, blacksmith, bakery, town hall, stable and storehouse; the outskirts' plots — orchard, vegetable garden, hay yard, lily pond, graveyard, village green, lumber yard, wayside shrine —, the generator's goblin camp and wizard totem, the seeded abandoned castle; layered ASCII voxel models, quarter-turn rotation, foundations and plinths down to the ground, doors and stairs a player walks through and up), the terrain brush (raise / lower / flatten / smooth on smooth heightfield ground, seamless across chunk borders, ground cover moved along), the acknowledged `placePrefab` / `editTerrain` commands, the batched `mapEdited` edit (one packed broadcast, one transactional write), and the client's panel (P), toolbar, key bindings, ghost / brush previews and the wiki's prefab entries. Use when the user mentions the map editor, editing the map, building mode, creative mode, admins building, prefabs, pre-made structures or houses, the cottage, the log cabin, the stone house, the barn, wells, the watchtower, animal pens, wheat fields, villages, placing a castle or camp by hand, thatched cottages, brick houses, the tavern, the village fountain, market stalls, windmills, the chapel, apiaries, gazebos, cottage gardens, the town hall, townhouses, the blacksmith, bakery, stable or storehouse, orchards, hay yards, ponds, graveyards, lumber yards, shrines, voxel models, rotating a prefab, the terrain brush, sculpting, raising or lowering or flattening or smoothing the ground, oak planks, or the `mapEdited` event.
---

# Map editor

The map editor is a game mode (see `worlds-and-admin`, "Game modes") an
admin switches into with `/gamemode map-editor`. They fly like a spectator
(no-clip, untouched, unharmed, visible to others) and their two hands
become the map editor's tools: blocks, prefabs and the terrain brush. Every
rule is the server's; the client only aims and previews.

The map editor is a desktop tool for admins at a keyboard and mouse: it
has no touch controls of its own (no touch menu button, no compact
layout), and does not need them. Its hands still go through the shared
`useCombatControls` path and gate on `isAimEngaged()` like everything that
reads the aim.

## The mode

`GameModes/game-modes/map-editor.ts`: `movement: "noclip_flight"`,
`visible`, not `tangible`, not `interacts`, `invulnerable`, plus the two
flags the mode added:

| Flag | Read by |
| --- | --- |
| `edits_map` | `GameModes/world-interaction-inputs.ts`' `isInputAllowedInGameMode`: of the world-interaction inputs a non-interacting mode drops, a mode that edits the map keeps `MAP_EDITOR_BLOCK_EDIT_INPUT_TYPES` (`placeBlock`, `startBreakingBlock`) — `process-inputs.ts` asks `canPlayerMakeInput(uid, type)`. `apply-block-edit.ts` hands those to `simulation/map-editor/map-editor-block-edits.ts`. `MapEditor/map-editor-reach.ts`' `blockEditReachForGameMode`. On the client: `useCombatControls` hands both presses to `game/map-editor/map-editor-controls.ts`, the HUD swaps the hotbar for `MapEditorToolbar` and hides the ability bar, `BlockPlacementPreview` aims with `aimMapEditor`, the ghost and brush previews show. |
| `admin_only` | `AdminPlayerCommandController`'s `setGameMode` refuses to put a non-admin in the mode (`opts.admins`, the server's `AdminStore`): "Bob is not an admin: only admins can be put in Map Editor mode." The `placePrefab` / `editTerrain` handlers refuse non-admins too. |

The mode is remembered across worlds like any game mode. A map editor
leaving it (or the world) closes the panel (`useCloseMapEditorWhenLeft`).

## Blocks

`simulation/map-editor/map-editor-block-edits.ts`: a map editor's
`placeBlock` places any `MAP_EDITOR_PALETTE_BLOCK_TYPES` block (every block
type but the world's unbreakable ones — `MapEditor/map-editor-palette.ts`)
with nothing taken from the inventory; `startBreakingBlock` breaks at once,
drops nothing and logs a plain `blockBroken` (no cracks, no hold). Both at
`MAP_EDITOR_REACH` (32, against `BLOCK_INTERACTION_REACH`) and regardless of
the world's `building` setting — the map editor builds the worlds nobody
else may. A player's other rules hold: empty cells only, never under the
terrain or through a body, unbreakable blocks stay. The shared checks are
`simulation/block-edit-checks.ts`. The client (`map-editor-block-edits.ts`)
applies both optimistically, like the hotbar's placements; a PORTAL from
the palette needs a `/portal` destination (`world/blocks/portal-placement.ts`,
shared with the hotbar).

`OAK_PLANKS` (the cottage's walls) is an ordinary block too: an item, a
drop, a texture and a by-hand recipe (one log → four planks).

## Prefabs

`packages/lorahworld-common/src/Prefabs/` (`@lorahworld/common/Prefabs`) is
the registry of pre-made structures — an id in `PrefabType.ts`'
`prefabIds` and a definition in `prefabs/` (assembled by
`prefabs/registry.ts`). A definition has `bounds(context)` (cheap, for the
preview) and `place(context)` → blocks + bounds, with a context of
`anchor` (the cell its ground layer rests in, under its middle),
`rotation` (0–3 quarter turns clockwise from above; 0 faces its front
south; `prefab-rotation.ts` turns an offset `(dx, dz)` → `(-dz, dx)` like
`rotateBlockFacing`), `seed` (only `seeded` prefabs read it) and
`groundCellY(x, z)` (where the ground lies under a column).

| Prefab | Built from |
| --- | --- |
| `cottage` | `prefabs/cottage-model.ts`: a voxel model — one ASCII picture per layer, bottom up, rows north → south, a legend char per block (`voxel-model.ts`' `parseVoxelModel`; `.` / space empty; a legend entry carries a `facing` for an orientable block and a `growth_stage` for a growing one). Planks walls on a log frame, cobblestone floor border and chimney, stone-stair roof with a brick ridge, a hearth between two bookshelves, chest, workbench, a woven rug, lanterns and flowers by the step and flower pots on the front windowsills — the cottage blocks (see `voxel-blocks`), so a village glows at night. A cobblestone foundation under each solid ground-layer block, down to the ground (`voxel-prefab.ts`, at most `MAX_PREFAB_FOUNDATION_DEPTH` = 8). |
| `log_cabin`, `stone_house`, `barn` | The village's other buildings, each a voxel model beside the cottage's (`*-model.ts` + a `createVoxelPrefab` wrapper): a one-room cabin of whole logs with a woodpile under the eaves and a lantern by its door inside; a two-storey house — cobblestone below, timber-framed above, a hearth with its chimney outside the west gable, a two-wide flight of stairs along the north wall up through an opening railed with fences, a bookshelf beside the alchemy table upstairs; a tall barn with great doors three wide up a ramp, a loft door and four fenced stalls. Cobblestone foundations. |
| `water_well`, `watchtower` | A round cobblestone well with `STILL_WATER` in its shaft a block below the rim (no foundation under the water — it is not solid), log posts, a windlass and a little stair roof; a cobblestone tower whose stair winds round a pillar (eight stairs, each facing the side it is climbed from, corners included) to a jettied lookout railed with fences under a pyramid roof. |
| `thatched_cottage`, `brick_house`, `tavern` | The houses of the village blocks (see `voxel-blocks`), each glazed all round with `GLASS_WINDOW`s facing out of their walls, an `OAK_TABLE` with `OAK_CHAIR`s facing it, `BARREL`s, and a hearth under a `CLAY_BRICKS` chimney past the ridge: a long, low cottage of `PLASTER` between courses of `TIMBER_FRAME` on oak corner posts under `THATCH_STAIRS` and a `THATCH` ridge (9 × 7); a two-storey townhouse of clay brick with stone brick quoins and string course, gable to the street under a stone-stair roof, a two-wide flight of `OAK_STAIRS` up the west wall to a railed study (9 × 9); and the tavern, a hall four blocks high (13 × 9) of pine boards and timber framing between oak posts under a great thatch, two long tables and a small one, a bar of barrels down its east side with the chest, a workbench and stacked barrels behind it, hay bales and barrels by the door. Cobblestone foundations. `VillageHouses.test.ts` holds every window looking out and every chair drawn up to a table, at every rotation. |
| `village_fountain`, `market_stall` | What makes a square: a round pool nine blocks across — `STILL_WATER` inside an octagonal rim of `STONE_STAIRS` facing out (a ring of seats; stone brick at its corners), a stone brick pedestal in the middle carrying a `FOUNTAIN` (see `voxel-blocks`) two blocks up, lanterns and flower pots on the rim's corners, roses and tulips at the plaza's; and a stall (5 × 5) on four log posts under an awning striped in `CHERRY_PLANKS` and `BIRCH_PLANKS` that steps up over the back, a counter of barrels showing off pumpkins, a flower pot and a lantern, barrels and a chest behind, open at the sides for the stallholder. Cobblestone foundations. |
| `windmill`, `chapel` | The tall landmarks: a square windmill (tower 5 × 5, 14 layers) of cobblestone, plaster and timber framing under a thatched cap, its sails on the front — a log axle out of the wall to a hub nine up, four `WOOD_LOG` stocks four long with `TIMBER_FRAME` cloth along each, turned like a pinwheel, two blocks clear of the wall (stocks of fence read as a ladder — a fence's rails run into the solid cloth beside it) and high enough that the lowest sail clears a head on the door's step; a stone chapel (7 × 11) with tall windows down both sides and one behind the altar, three rows of `OAK_STAIRS` pews facing the altar (`CANDLES` on it) either side of a woven runner, and an open belfry on the ridge over the door, a lantern hung in it for a bell, under a stone spire. Cobblestone foundations. |
| `apiary`, `gazebo` | The garden pieces: a fenced bee garden (7 × 7, a gate south) planted with lavender, sunflowers, daisies, cornflowers and poppies round three `BEE_HIVE`s on log stumps (set down at `APIARY_HIVE_GROWTH_STAGE`, filling faster for the flowers), a barrel and a lantern — dirt under its fence; and an open eight-sided pavilion (7 × 7) of birch boards a block up, an oak stair to it on each side between slender fence posts, a `TEA_TABLE` with four chairs and four lanterns under a stepped thatch roof — cobblestone foundation. `VillageCharacter.test.ts` holds the fountain playing in its pool with its seats facing out, the stall's stripes, the windows looking out, the hives among enough flowers and the gazebo's chairs at its table, at every rotation; `VillageLandmarks.test.ts` the sails' pinwheel clear of the wall and the pews facing the altar. |
| `cottage_garden` | The cottagecore blocks' showcase (see `voxel-blocks`): a garden seven blocks square inside a `WHITE_PICKET_FENCE`, in under a rose arch of `ROSE_TRELLIS`es three blocks up over its south gate, roses and lavender along the north fence, a `TEA_TABLE` with two chairs and a lantern, a `PICNIC_BLANKET` two by two with a `PICNIC_BASKET` and `CANDLES`, daisies by the gate. Dirt under its fence. `VillageCharacter.test.ts` holds its fence, arch, chairs and picnic at every rotation. |
| `animal_pen`, `wheat_field` | Paddocks closed by `OAK_FENCE` (no mob steps over one; a player hops it): the pen with a plank trough of still water and a lean-to; the field sown with `WHEAT` at its ripe stage (`WHEAT_FIELD_GROWTH_STAGE` — real crops, harvested and replanted like any) round a pumpkin-headed scarecrow. Dirt foundations under their fences. |
| `townhouse`, `bakery`, `blacksmith` | The town's street (width × depth × height, front south): a narrow timber-framed house (5 × 12 × 12), its side walls blank and its roof flush with them so neighbours can stand hard by, the upper storey jutting over the step, stairs up to a bedroom; a brick and plaster shop (11 × 10 × 11) under a striped awning, a counter facing the door and a great oven behind it; a cobblestone smithy (12 × 10 × 12), its workshop beside an open forge under one long slate slope — a raised fire under a brick hood, a `STONE_BATTLEMENT` for an anvil, a quenching barrel, a water trough. Cobblestone foundations, like the next row's. |
| `town_hall`, `stable`, `storehouse` | The town's landmark (15 × 13 × 22; its roof and clock tower are layers of their own, `prefabs/town-hall-roof.ts`): a pillared portico under a balcony, a hall with a long table, a two-wide flight up to the council's room; a long thatched shed (14 × 9 × 7) open along its front, three stalls and a tack bay, with no floor — it stands on the bare ground; a tall granary (10 × 12 × 13) with a doorway two wide up a ramp, a hoist with a bale hanging over it and stairs up to a loft. |
| `orchard`, `vegetable_garden`, `hay_yard`, `lumber_yard` | A village's working plots, on dirt foundations: seven small fruit trees (apple and cherry) in an `OAK_FENCE` (13 × 11); four beds in a `WHITE_PICKET_FENCE` (11 × 10), sown with real `WHEAT` at every stage and pumpkins round a scarecrow; stacked bales, a loaded hand cart and a trough behind an opening three wide (13 × 11); long piles of logs, a lean-to over sawn boards and a campfire, open to the south (13 × 9). |
| `lily_pond`, `graveyard`, `village_green`, `wayside_shrine` | The quiet ones: `STILL_WATER` held a block up inside a winding stone rim, a jetty and benches (13 × 10); headstones either side of a path to a stone cross, inside a low mossy wall (11 × 11); one great oak over benches, flower beds and a picnic, open all round (13 × 11, on dirt); a pillar with `CANDLES` in its niche under a tiny roof (3 × 4). Cobblestone foundations but the green's. |
| `goblin_camp`, `wizard_totem` | `prefabs/structure-prefabs.ts`: the `Structures/` fixed layouts with their clearing radius (the totem on a stone foundation). Blocks only — no garrison is ever posted at a placed copy. |
| `abandoned_castle` | `prefabs/abandoned-castle.ts`: rolled from the seed with the generator's own `rollAbandonedCastleLayout` + `abandonedCastleBlocks` (layout, ruin and loot), footprint centred on the anchor, its plinth following `groundCellY` per column (an `IStructureSite` with a `chunk_size: 1` ground grid). Its height per seed/rotation is cached for `bounds`. |

To add a hand-built prefab: draw a voxel model beside `cottage-model.ts`,
wrap it with `createVoxelPrefab`, add the id and the registry entry. The
wire schema, the panel's list, the ghost and the wiki walk the registry.
Layers too regular to draw by hand (posts, tree crowns) are stamped with
`stampedLayer` (`prefabs/model-layers.ts`).

**Build for a village too.** The villages raise these same prefabs (see
`villages-and-quests`), and all they know of one is its bounds and its
anchor: draw it facing south, its door or way in at the front on the
anchor's column — where the footpath arrives; an asymmetric model sets its
`origin` for it — with the cells before it open. It stands there on a level
pad *without* its foundation, so nothing may depend on one. Being in the
registry does not put it in a village: list it in a spec's `buildings`,
`landmarks` or `outskirts.plots`.

What a model has to respect: a fence's rails run into any solid cube beside
it, logs only stand upright, still water needs a rim as high as itself
(raised, not dug — nothing under the ground layer shows), and crops go in
the ground layer.

**Build for a player's size.** A character stands about 2.8 blocks tall
(`getPlayerCollisionBody`, radius 0.4), so a doorway or a room needs three
clear blocks over its floor — the cottage's door was two and nobody could
get in. A stair at layer `k` needs layers `k+1..k+4` clear over it (the head
of a body stepping off it onto the next stair's tread reaches `k+4.3`), so an
upper floor is left open over a flight's last steps, and a spiral repeats
no sooner than eight layers up. `Prefabs/PrefabWalkways.test.ts` walks a
default body through each building's door and up its stairs with
`stepPlayerMovement`, failing on any overlap or a body that never arrives —
add a walk for a new building (`walkPrefab`, `src/tests/prefab-walker.ts`).

The server's `simulation/map-editor/apply-place-prefab.ts`
(`resolvePlacePrefab`): the actor must be there, spawned, alive and
`edits_map` (`map-editor-actor.ts`), the anchor within reach, every chunk
the bounds cover generated (`map-editor-opts.ts` — a chunk generated later
would lay its own trees over the edit), everything inside the world's
height. Then whatever stood inside the bounds is cleared and the blocks
laid, the foundation read from the live terrain (`prefab-ground.ts`); the
world's unbreakable blocks are never cleared or built over. Breaks in
progress on touched cells are let go (`blockBreakingStopped`).

## Terrain brush

`MapEditor/terrain-brush/`: `TERRAIN_BRUSH_TOOLS` (`raise`, `lower`,
`flatten` — to the `level` first pressed on —, `smooth`), radius 1–8
(default 3), `TERRAIN_BRUSH_STEP` 0.5 at the middle fading to the rim.
`brush-stroke-heights.ts` computes the new height of each lattice vertex
under the brush; `apply-terrain-stroke.ts` writes it into every
`heightfield` tile that holds the vertex (aprons included), so chunk
borders stay seamless. Only smooth ground (`biome_v2`'s tiles) has vertices:
a terraced or flat world answers `not_sculptable`.

`simulation/map-editor/apply-edit-terrain.ts` (`resolveEditTerrain`) takes
the tiles of every chunk the brush (plus a block) covers, refuses
`not_generated` / `out_of_reach` like a prefab, swaps each reshaped tile in
under its own id (`MapEditRecorder.replaceTerrain` →
`noteChunkTerrainReplaced`, so the server's collision cache drops the old
tile and indexes the new — see `terrain`) and moves the ground cover lying
on it (`ground-cover-reseating.ts`, `Blocks/ground-cover.ts`' 
`isGroundCoverBlockType`: grass, flowers, bushes, crops, carpets) to the new
resting cell — or removes it where nothing can rest. Standing blocks (trees,
walls) stay where they are.

## One edit on the wire and in the database

A prefab or a stroke is one `mapEdited` entry (`Blocks/BlockEditLogEntry.ts`:
`broken` cells, `placed` blocks, replaced `terrain` tiles with their chunk,
`by_uid`), gathered by `map-edit-recorder.ts` so each cell is reported once
as it ends up. It is broadcast to the whole world as one packed
`mapEdited` event (`SocketEvents/AnnounceMapEditedEvent.ts`: blocks and
tiles ride a terrainLoaded-style binary payload, the emptied cells an
Int32 array — `packedMapEditedEventForSocket` in `world/socket-binary.ts`)
and persisted through the world's queue by `db/queries/world-blocks/applyMapEdit.ts`
(deletes and upserts in batches of `MAP_EDIT_BATCH_SIZE` = 500, the tiles by
`world-terrain/saveEditedTerrain.ts`) inside one transaction
(`world-runtime.ts`) — whole or not at all, idempotent on retry.

`placePrefab` and `editTerrain` are acknowledged admin per-player commands
(the target is the requester): `SocketEvents/PlacePrefabRequest.ts` /
`EditTerrainRequest.ts` → `socket-handlers/admin/` →
`AdminPlayerCommandController` → the world's game loop → a
`TAdminPlayerCommandResult` (`placed` / `cleared` / `bounds`, or `vertices` /
`tiles` / `ground_cover`). Refusal codes `not_map_editor`, `out_of_reach`,
`not_generated`, `not_sculptable` are phrased by
`admin/explain-admin-player-command-failure.ts`.

## Client

| Where | What |
| --- | --- |
| `stores/useMapEditorStore.ts` | The tool in hand (`blocks` / `prefabs` / `terrain`), the palette block, the prefab with its rotation and seed (`randomPrefabSeed`), the brush and radius; the panel's `open` (the `mapEditor` menu dialog in `menu-dialogs.ts`). |
| `game/map-editor/map-editor-controls.ts` | The two hands per tool; the attack hand repeats every `MAP_EDITOR_REPEAT_MS` (180) while held. |
| `game/map-editor/map-editor-aim.ts` | The crosshair's target at `MAP_EDITOR_REACH` (`aimed-block-target.ts` takes the reach). |
| `game/map-editor/map-editor-requests.ts` | `placePrefab` / `editTerrain` through `GameServerConnection`; refusals and placed prefabs toast; one stroke in flight at a time. |
| `controls/useMapEditorKeyBindings.ts`, `game/map-editor/map-editor-keys.ts` | P the panel, 1 / 2 / 3 the tools, R / Shift+R turn the prefab, [ / ] the brush radius, a middle click picks the aimed block into the palette. |
| `hud/map-editor/` | `MapEditorDialog` (palette by material — `palette-view.ts` —, prefab list with rotate / reroll, terrain tools), `MapEditorToolbar` in the hotbar's place (its Palette button opens the panel too). |
| `world/map-editor/PrefabPlacementPreview.tsx`, `TerrainBrushPreview.tsx` | The prefab's instanced ghost and bounds (`prefab-ghost.ts`, cached per prefab / rotation / seed; the foundation is not shown) and the brush ring. |
| `hooks/useHandleMapEditedEvent.ts`, `map-editor/map-edit-application.ts` | Applies a `mapEdited` to the chunks this client holds (`useBlocksStore.applyMapEdit`, `useTerrainStore.replaceTerrainDefinitions`) and redraws the chunks whose ground moved; a chunk streamed later already carries the edit. |
| `app/docs/structures/` (`prefab-wiki-entry.tsx`, `block-count-chips.tsx`, `components/docs/prefab-wiki-stats.ts`) | The wiki's prefab section: each prefab's size and block counts. |

## Tests

Common `GameModes/GameModes.test.ts`, `Prefabs/Prefabs.test.ts`,
`Prefabs/VillagePrefabs.test.ts`, `Prefabs/VillageHouses.test.ts`, `Prefabs/VillageCharacter.test.ts`, `Prefabs/VillageLandmarks.test.ts`, `Prefabs/TownBuildings.test.ts`, `Prefabs/VillagePlots.test.ts`, `Prefabs/PrefabWalkways.test.ts`,
`MapEditor/terrain-brush/TerrainBrush.test.ts`, `GameState/MapEditor.test.ts`,
`SocketEvents/MapEditorEvents.test.ts`; server
`game-loop/GameTickMapEditor.test.ts`, the map editor blocks of
`AdminPlayerCommandController.test.ts` and `setup-connection-handlers.test.ts`;
client `game/map-editor/*.test.ts`, `components/docs/prefab-wiki-stats.test.ts`.

Caveats: a prefab or stroke reaching an ungenerated chunk is refused (fly
closer first); the brush moves ground cover only, not trees; placed camps,
totems and castles have no garrison (a castle's loot chests are filled).
