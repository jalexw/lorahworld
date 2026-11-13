---
name: farming
description: Lorahworld's farming system — growing blocks that advance stage by stage (the wheat crop, the bee hive that fills with honey), the farming registry and its growth boosts (flowers round a hive, water by a crop — the sea's, a trough's or a fountain's —, the rain), the server's once-a-second farming step and the per-world growth index, tilling the ground with a hoe, sowing seeds on tilled soil, harvesting (right click, or breaking a ripe crop / full hive) scaled by the botany skill tree, wild bee hives generated in trees, growth stages on blocks (wire, persistence, rendering by stage), the bee particle effect, the full-hive honey glow and the crosshair farming hint. Use when the user mentions farming, crops, wheat, seeds, planting or sowing, tilling, a hoe or rake, tilled soil or farmland, growth or growth stages, bee hives, bees, honey, harvesting, botany, water or rain speeding growth, or adding a new crop or a new producer block.
---

# Farming

A **growing block** is a voxel block that passes through stages over time
and can be harvested at its last: the wheat crop (sprouts → ripe) and the
bee hive (empty → full of honey). To the system they are the same thing —
a crop is sown from seeds on soil and replanted when harvested, a
*producer* (the hive) is emptied — so a new crop or producer is one
registry entry, not a code path.

## Common (`packages/lorahworld-common/src/Farming/`, `@lorahworld/common/Farming`)

| File | Role |
| --- | --- |
| `FarmBlockDefinition.ts` | `GROWING_FARM_BLOCK_TYPES` (`BEE_HIVE`, `WHEAT`), `IFarmBlockDefinition`: `kind` (`crop` \| `producer`), `display_name`, `stage_names` (one per stage — as many as the block type's `growth_stages`), `stage_growth_seconds` (base pace), `boosts`, `harvest` (`action_name`, `drops` — item drop entries tagged with the `yield` kind (`crop` \| `honey` \| `seeds`) the botany modifiers scale —, `resets_to_stage`, the `skill_tree_id` it trains (botany) and its `experience`), and for a crop its `soil_block`. |
| `FarmGrowthBoost.ts` | What speeds growth, as data: `nearby_blocks` (blocks of some types in a box round the block — flowers round a hive: `bonus_per_block` up to `max_bonus`), `nearby_water` (a water terrain surface within `radius`, at most `max_depth` below — or a block of water, `WATERING_BLOCK_TYPES` in `farm-surroundings.ts`: a trough's `STILL_WATER` or a `FOUNTAIN`, within `radius` and `max_depth` up or down, counted by the server's cached `countBlocksNearCellCached` in `simulation/farm-world-lookups.ts`), `weather` (the world's weather, e.g. rain). The multiplier is 1 + the sum of the bonuses. Magic can also push growth on outright: life magic's Verdant Growth moves every growing block within its radius on a stage (`simulation/spell-grow-crops.ts`, see `magic`). |
| `farm-blocks/bee-hive.ts`, `farm-blocks/wheat.ts` | One entry per file, with their tuning constants (`BEE_HIVE_*`, `WHEAT_*`). |
| `farm-registry.ts` | `FARM_BLOCK_DEFINITIONS`, `getFarmBlockDefinition` (null for non-growing types), `listFarmBlockDefinitions`, `listCropsSownOn`, `isSoilBlockType`, `getFarmBlockLastStage`, `getFarmBlockStageName`, `isFarmBlockHarvestable`. |
| `farm-growth.ts` | Pure growth math, in ticks: `FARMING_UPDATE_INTERVAL_SECONDS` (1), `getFarmingUpdateIntervalTicks`, `getFarmStageGrowthTicks` (seconds × tickrate), `IFarmGrowthSurroundings` (injected: count blocks near a cell, water near a cell, the weather), `getFarmGrowthMultiplier`, `getMaxFarmGrowthMultiplier`, `stepFarmGrowth` (bank `elapsed × multiplier`, advance at most one stage per update, hold at the last), `estimateFarmGrowthSeconds` (wiki). |
| `farm-surroundings.ts` | Pure lookups: `blockTypeLookupOf`, `findBlocksNearCell` (also what the client's bee effect uses, so bees fly to exactly the flowers that count), `WATER_TERRAIN_TYPES` (`OCEAN`), `surfaceTerrainsNearColumn` (through the terrain record's chunk index, never a scan), `isWaterNearCell` (a flat `OCEAN` tile, or the open water over a smooth heightfield column — the sea or a lake of `biome_v2` — within the radius and depth), `sampleTerrainSurface` (the surface's material at the point and `rest_cell_y`, the cell something set down there rests in — `terrainRestingCellY`, see `terrain`). |
| `tilling.ts` | Where a hoe tills: `TILLABLE_TERRAIN_TYPES` (grass, dirt, dry grass, autumn grass — the cell resting on level ground: a flat tile at the cell's floor, or a gentle, dry column of smooth ground whose lowest point lies in the cell; tilled soil and crops there are drawn hugging the slope, see `terrain`), `TILLABLE_BLOCK_TYPES` (the top of a `DIRT` block), `isClearedByTilling` (zero-hardness non-solid decorations — a grass tuft, a flower — are cleared and dropped), `checkTillCell` (injected lookups; the server resolves with it and the client mirrors it), `canSowInCell`, `isGroundedFarmBlockType` (tilled soil and crops break when the dirt under them does). |
| `harvest-modifiers.ts` | `resolveHarvestModifiers(skills)`: the botany tree's character modifiers — `HARVEST_YIELD_MODIFIERS` maps each yield kind to its modifier (`crop_yield`, `honey_yield`, `seed_yield` → per-yield multipliers), `DOUBLE_HARVEST_MODIFIER` (`double_harvest_chance`, capped at `MAX_DOUBLE_HARVEST_CHANCE`). The wiki quotes the same tables. |
| `harvest-yield.ts` | `rollFarmHarvest(definition, modifiers, roll)`: roll the harvest table, scale each stack by its yield's multiplier with stochastic rounding (`scaleHarvestQuantity`: +20% on one item is a one-in-five chance of a second), double the produce on a double harvest — never the `UNDOUBLED_HARVEST_YIELDS` (seeds). |

Blocks (`Blocks/farm-block-types.ts`): `BEE_HIVE` (non-solid `cube` —
wild hives hang under canopies, and a solid floating block would be a
ledge for mobs to spawn on (spawning reads the heightfield) — `growth_stages` 5), `TILLED_SOIL`
(shape `tilled_soil`, hardness 0.4, drops nothing — `BLOCK_TYPES_DROPPING_NOTHING`),
`WHEAT` (shape `crop`, hardness 0, `growth_stages` 5, drops its seed back).
A block type with `growth_stages` carries `growth_stage` on its
`WorldBlockDefinition` (`createWorldBlock` always sets it for growing types;
the schema refuses it on other types or past the last stage;
`getWorldBlockGrowthStage`, `isWorldBlockFullyGrown`).

Items (`Inventory/farming-item-types.ts`): `hoe` (`{ kind: "till" }`, gear,
earth ×2 mining), `wheat_seeds` (`{ kind: "plant", block_type: "WHEAT" }`),
`wheat` (produce, no use yet), `honey` (food), `bee_hive` (places the
hive). Sources: tall grass sheds seeds (`TALL_GRASS_SEED_DROP_CHANCE`),
goblins carry hoes and seeds (`GOBLIN_HOE_DROP_CHANCE`,
`GOBLIN_WHEAT_SEEDS_DROP_*`), breaking a hive drops it, and admins `/item`.

## Simulation (`GameState/simulation/`)

- **Growth index.** `IWorldBlockData.growth_progress` (cell key → ticks
  banked towards the next stage) holds every growing block and only those —
  `setWorldBlock` / `removeWorldBlock` keep it, `setWorldBlockGrowthStage`
  moves a block to another stage in place (resets its progress, and
  deliberately leaves `revision` alone: the type, so collision, is
  unchanged). Progress is not persisted; a restart costs at most the
  progress within each block's current stage.
- **`advance-farming.ts`** (`advanceFarming`, the builder's `advanceFarming()`,
  called by the server's `simulate.ts` after the weather): once a farming
  interval, walk the index, skip blocks at their last stage, step the rest
  with their multiplier from `farm-world-lookups.ts`
  (`createFarmGrowthSurroundings`), and log each stage change as
  `blockUpdated` (`by_uid: null`). Blocks grow wherever they are, players
  near or not. A hive's flower count (847 cell lookups) is cached per cell
  by `nearby-block-counts.ts` and recounted only once a chunk its reach
  overlaps has changed (`Blocks/block-chunk-revisions.ts`, stamped by
  `setWorldBlock` / `removeWorldBlock`) — uncached, a world with ~200 wild
  hives spent 70-90 ms on one tick a second here (see
  `server-performance`).
- **`apply-farming-actions.ts`**: `resolveTillSoil` (the held slot's item
  tills; `checkTillCell` against the state via `createTillingLookups`; a
  cleared decoration drops as if broken; logs `blockPlaced` of the soil),
  `resolvePlantSeed` (the slot's `plant` item's crop onto its soil — the
  soil is *replaced*, `blockPlaced`; one seed taken), `resolveHarvestBlock`
  (a harvestable block: `payOutFarmHarvest`, then back to
  `resets_to_stage`, `blockUpdated` with the harvester). Reach and
  liveness are `validateBlockEditActor` (shared with block edits).
- **`harvest-farm-block.ts`** `payOutFarmHarvest`: roll with the harvester's
  botany modifiers, pop the drops out of the cell (`scatter-block-drops.ts`),
  grant the harvest's `skill_tree_id` (botany) its experience
  (`skillsUpdated` via the block edit opts' `logCombat`).
- **`farm-block-breaks.ts`** (`applyFarmBlockBreak`, run by every completed
  break): a ripe crop or full hive also pays out its harvest; a crop leaves
  its `soil_block` behind (`blockBroken` then `blockPlaced` of the soil);
  breaking a solid block under tilled soil or a crop breaks that too, soil
  and all.

Tests: `Farming/Farming.test.ts`, `GameState/Farming.test.ts`,
`packages/lorahworld-game-server/src/game-loop/GameTickFarming.test.ts`, and
`FarmingE2E.test.ts` (the real loop on the `test-farm` world).

## The farm test world

`TestWorlds/farm-test-world.ts` (`test-farm`, flat grass, no mobs; see the
`terrain` skill's test worlds) lays a small farm east of spawn:
`farmTestWorldLayout()` names wheat at stages 0–4, a bare tilled soil cell,
bee hives at stages 0–4 beside a flower bed, and a lone full hive with no
flowers in reach. Boot a server with `DEFAULT_WORLD_ID=test-farm` to try
harvesting, the hive's looks per stage and the bees without waiting for
anything to grow.

## Wire and persistence

`tillSoil` / `plantSeed` (position + hotbar slot) and `harvestBlock`
(position) are world inputs like the block edits (see `socket-events`);
growth and harvests broadcast `blockUpdated { block, by_uid }` to the world.
`TBlockUpdatedLogEntry` is a persisted edit: `applyBlockEdit` upserts the
row's `block_type` and `growth_stage` keeping `placed_by_uid`. The stage is
the `world_blocks.growth_stage` column (migration
`00019-block-growth-stage.ts`), written by placements and chunk saves and
read by `loadWorldBlocks` (which goes through `setWorldBlock` so the growth
index is built).

## World generation

`bee_hive_chance` on a tree kind (`ITreeKindDefinition`; oak, birch and
maple 0.2, cherry 0.3, aspen 0.15, acacia 0.12, jungle 0.1) and `biomes/bee-hives.ts`
(`planTreeBeeHive`): rolled from the tree's seed salted with
`BEE_HIVE_SEED_OFFSET`, hung beside the trunk at least
`BEE_HIVE_MIN_HEIGHT` up with open air beneath — in a free cell under the
canopy or in place of one of the tree's own underside leaves, the lowest
first so it can be reached — at a rolled stage. The generator places hives
last, so nothing else in a chunk moved — but for the birds' nests
(`biomes/bird-nests.ts`, see `terrain`), placed after them, which never
take a hive's cell or the open air beneath one. `biomes/bee-hives.test.ts`.
The wiki's item entries quote each tree kind's chance ("Found wild",
`components/docs/tree-dweller-wiki-stats.ts`, for the hive and the nest
alike) beside the farming page's "Wild bee hives" card.

## Client (`apps/lorahworld-client/src/`)

| File | Role |
| --- | --- |
| `game/world/blocks/farm-block-appearance.ts` | The `tilled_soil` slab (`TILLED_SOIL_HEIGHT`) and the `crop` geometry (the slab, group `CROP_SOIL_GROUP`, plus a hash of four sprite planes, `CROP_STALK_GROUP`); materials: the furrowed soil, a crop's stage sprite, the hive's six faces per stage with its honey glowing (`beeHiveHoneyGlow`: a full hive's honey mask as the emissive map). `block-appearance.ts` delegates to it. |
| `game/world/blocks/block-instance-placement.ts` | A growing block's *variant* is its growth stage (so each stage is its own instanced mesh); soil and crops lie square (yaw 0, scale 1) so a field's furrows line up; a hive turns its entrance to a hashed side. |
| `game/world/textures/bee-hive-textures.ts`, `crop-sprites.ts`, `farming-sprites.ts` | The hive's faces per stage (honey drips grow with the stage; `renderBeeHiveHoneyMask`), each crop's stage sprites (`CROP_SPRITES`), the farming item icons (re-run `scripts/render-item-icons.ts`). `TILLED_SOIL`'s furrows are in `block-face-textures.ts`. |
| `game/farming/farm-right-click.ts` | Pure: `resolveFarmingRightClick` (harvest a ripe crop / full hive whatever is held, else a hoe tills the aimed cell or the one before it, else seeds are sown on the aimed soil), `blockLeftBehindWhenBroken`, `optimisticFarmingBlock`. |
| `game/controls/farming-controls.ts` | Reads the aim and the stores (where the world's `building` setting is disabled only a harvest is left — tilling and sowing change blocks, and the server refuses them there too), sends `harvestBlock` / `tillSoil` / `plantSeed`, shows tilled soil or the sown crop optimistically (`optimisticPlaceBlock` / `optimisticReplaceBlock`), plays `harvest` / `till_soil` / `plant_seed`. `useCombatControls` runs it first on right click. |
| `game/stores/useBlocksStore.ts` | `applyBlockUpdated` (skipped while an edit is in flight), `optimisticReplaceBlock` (rolls back to the replaced block), `optimisticBreakBlock(…, leaves_behind)` (the mining controller shows a broken crop's soil at once). |
| `game/hud/farming/FarmTargetHint.tsx`, `farm-target-hint.ts` | Under the crosshair: the crop's or hive's stage ("Half full (3/5)") and, when ready, "Right click: Collect honey". |
| `game/world/effects/bees/` | The bee particle effect: bees flying between the nearest hives and the flowers in their reach (the same `findBlocksNearCell` rule the server's boost uses), buzzing round a hive with none. |
| `game/items/farming/` | Held models: `HoeModel`, `SeedsModel`, `WheatModel`, `HoneyModel`; the hive in hand is a `BlockItemModel`. |
| `app/docs/farming/` | The wiki's farming page (see `wiki-docs`). |

## Recipes

**Add a crop** (carrots, say): a block type with `growth_stages` and shape
`crop` (in `farm-block-types.ts`, appended to `BLOCK_TYPES`), a
`farm-blocks/<crop>.ts` definition (`kind: "crop"`, `soil_block:
"TILLED_SOIL"`, stage names, pace, boosts, harvest) registered in
`GROWING_FARM_BLOCK_TYPES` / `FARM_BLOCK_DEFINITIONS`, a seed item (`{ kind:
"plant", block_type }`) and a produce item with drop sources, a block drop
table entry (its seed back), a colour in `block-colors.ts`, stage sprites in
`crop-sprites.ts`, icons and held models. Everything else — growth, sowing,
harvesting, breaking to soil, the HUD hint, the wiki — follows the registry.

**Add a producer** (a block that fills and is emptied): a growing block type
(any shape; give it per-stage looks in `farm-block-appearance.ts`), a
`kind: "producer"` definition with its boosts and harvest, and a source for
it (an item that places it, a generator).

**A new boost kind** is a member of `TFarmGrowthBoost`, a case in
`getFarmGrowthBoostBonus` (and `getMaxFarmGrowthMultiplier`), and whatever
it needs on `IFarmGrowthSurroundings` (built from the state in
`farm-world-lookups.ts`).
