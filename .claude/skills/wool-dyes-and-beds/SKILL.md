---
name: wool-dyes-and-beds
description: Lorahworld's shepherding, dyeing and beds — wool (sheared from sheep with shears — the `shear` use action and the `shearMob` request — the fleece growing back over a few minutes, a sheep drawn shorn meanwhile, and slain unshorn it sheds a little), the mob fleece definition any woolly animal carries (`MobTypeDefinition.fleece`), what wool makes (the knit cap, the patchwork quilt, the woven rug, the bed), the dye registry (ten colours ground from flowers and plants, two mixed), dyeing garments that take a dye — carried or worn — in the inventory menu (`dyeItem`), and the bed block that sets its sleeper's spawn point in a world (`sleepInBed`, the per-world spawn points persisted with the character, waking beside the bed, a gone bed forgotten, `spawnPointUpdated`). Use when the user mentions wool, sheep shearing, shears, fleece, shorn sheep, dyes, dyeing, colouring clothes, beds, sleeping, spawn points, respawning at a bed, or adding a dye colour, a woolly animal or another bed.
---

# Wool, dyes and beds

Three small systems that grew out of the sheep. Each is data in a registry
with one server resolution and its wire event.

## Wool and shearing

| Where | What |
| --- | --- |
| `Combat/mob-fleece.ts` | `IMobFleeceDefinition` — the `item_type_id` the fleece is (wool), `shear_quantity` and `slain_quantity` (inclusive `[min, max]`), `regrow_seconds` — `SHEARING_REACH` (3, from the shearer's feet, horizontally) / `SHEARING_VERTICAL_REACH`, `isWithinShearingReach`, `isMobShorn(mob, tick)` and `fleeceRegrownTick`. |
| `Combat/sheep-mob-type.ts` | `SHEEP_FLEECE`: 1–3 wool a shearing, back in 4 minutes; 1–2 shed when slain unshorn. `MobTypeDefinition.fleece` makes any type woolly. |
| `Combat/ServerMobState.ts` | `shorn_until_tick`: the tick a sheared mob's fleece is back by (left on the mob afterwards — harmless; `isMobShorn` compares). |
| `GameState/simulation/apply-shear-mob.ts` | `resolveShearMob`: alive, shears (`use_action.kind === "shear"`) in the request's hotbar slot, a living mob with a fleece, not shorn, within reach → the wool pops out towards the shearer (`spawnDroppedItem`, origin `loot`) and `shorn_until_tick` is set. The sheep is not startled. |
| `GameState/simulation/apply-mob-loot.ts` | `dropMobLoot` adds the fleece's `slain_quantity` to the loot table of a woolly mob slain unshorn. |
| wire | `shearMob { mob_id, inventory_slot }` (a world interaction — spectators' are dropped); `mobStateUpdated.shorn: true` while shorn (`post-tick-broadcast/broadcast-mobs.ts`). |
| items | `Inventory/wool-item-types.ts`: `wool` (bulk material), `shears` (tool, `{ kind: "shear" }`, gear for `keep_equipment`, `SHEARS_MINING_SPEED` foliage ×3 — they clip leaves), `bed`. Shears are knapped at a workbench from 2 stones and a stick (`Crafting/recipes/wool-recipes.ts`). |

Wool makes the knit cap (3, by hand — `clothing-recipes.ts`; it comes off
the needles in its default red, dye it after), the patchwork quilt (4 and
two flowers, `cottage-decor-recipes.ts`), the woven rug (3 and a red
flower at a workbench, `decor-recipes.ts`) and the bed (3 over 3 of any
planks at a workbench — the `planks` material group).

**Client.** Right click with shears on a woolly animal (`game/shearing/`:
`shear-aim.ts` picks the nearest unshorn woolly mob whose upright body
cylinder the sight line crosses within reach and before any wall — the
NPCs' `rayUprightCylinderDistance`; `shear-controls.ts` plays `shear_wool`
and sends `shearMob`; `shear-target-hint.ts` is the crosshair's "Right
click to shear", shown by `hud/chest/ChestTargetHint.tsx` only while shears
are held). `useMobsStore` keeps `shorn`; `Mob.tsx` hands it to the model;
`SheepModel.tsx` draws the close-cropped coat (`sheep-fleece.ts`'s shorn
geometry, `SHEEP_SHORN_BODY` in `quadruped-bodies.ts` so the legs still
meet it); the wiki's mob preview has a "Shorn" toggle for any woolly type.
Icons: `game/world/textures/wool-sprites.ts`; held models: `game/items/wool/`.

**Add a woolly animal:** give its type a `fleece` (another item, or wool),
and draw its shorn look from the `shorn` model prop.

## Dyes

| Where | What |
| --- | --- |
| `Dyes/DyeId.ts`, `DyeDefinition.ts`, `dye-registry.ts` (`@lorahworld/common/Dyes`) | `dyeIds` (red, orange, yellow, green, blue, purple, pink, white, brown, black) and `DYES`: name, description, the hex `color` laid on cloth, the `item_type_id` (`<id>_dye`). `findDyeForItemType`. |
| `Inventory/dye-item-types.ts` | One pouch item per dye (`createDyeItemType`), bulk, no use action. |
| `Crafting/recipes/dye-recipes.ts` | The `dyes` crafting category, by hand: two pouches from a flower of the colour — red from `red_flowers`, yellow from `yellow_flowers` (dandelion, sunflower), blue from `blue_flowers`, purple from `purple_flowers` (lavender, orchid), white from `white_flowers` (daisy, lily, edelweiss) — green from a fern, brown from a mushroom, black from nightshade; orange (red + yellow) and pink (red + white) mixed. |
| `Dyes/dyeing.ts` | Pure: `isDyeableItem` (a wearable whose `tintable` is set), `currentDyeColor`, `canDyeItem` (dyeable and not that colour already), `applyDye(slots, equipment, dye_slot, target)` — one dye off the stack, the target (`{ kind: "inventory", slot }` or `{ kind: "equipment", slot }`) takes its colour as the stack's `color` attribute (see `inventory-and-items`, item attributes). |
| `GameState/simulation/apply-dye-item.ts` | `resolveDyeItem`: logs `inventoryUpdated`, and `equipmentUpdated` for a worn piece. Dressing, not a world interaction — spectators may dye. |
| wire | `dyeItem { dye_slot, target }`. |

**Client.** The inventory menu (`hud/inventory/inventory-dyeing.ts`,
`resolveDyeOnto`): with a dye picked up, a click on a garment that takes it
— a slot in the grid (`inventory-menu-selection.ts`, the dye stays in hand
for the next) or a worn piece on the equipment doll
(`equipment-menu-selection.ts`, which highlights the garments it would
colour) — or a drag of the dye onto one (`inventory-drag.ts`) sends
`dyeItem` (`useInventoryMenuCommands`, sound `dye_cloth`). A garment
already that colour asks for nothing; anything that takes no dye is moved
or swapped as ever. The icons are one pouch sprite filled per dye
(`wool-sprites.ts`); the held model `items/wool/DyePouchModel.tsx`.

**Add a dye:** an id in `DyeId.ts`, a definition in `dye-registry.ts`, the
item id in `Inventory/ItemTypeId.ts` (appended) and `dye-item-types.ts`, a
recipe in `dye-recipes.ts` (`Dyes/Dyes.test.ts` insists every dye can be
made), a held-model line in `HeldItemModel.tsx`, then re-run the icon script.

## Beds and spawn points

| Where | What |
| --- | --- |
| `Blocks/bed-block-types.ts` | `BED` (shape `bed`, non-solid furniture, orientable — its foot towards the placer —, ground-hugging), `BED_BLOCK_TYPES`, `isBedBlockType`. Drops itself. |
| `player/spawn-points.ts` | `IPlayerSpawnPoint { world_id, cell }`, one per world, at most `MAX_PLAYER_SPAWN_POINTS`; `findSpawnPointInWorld`, `withSpawnPointInWorld`, `normalizePlayerSpawnPoints`. Persisted as `PersistedCharacterState.spawn_points` (`character_states.spawn_points`, migration `00029`). |
| `GameState/simulation/spawn-points/` | `player-spawn-points.ts` (`state.player_spawn_points[uid]` holds *every* world's list from the join to the leave; this world reads and writes only its own entry, so a dungeon trip keeps the overworld's bed), `apply-sleep-in-bed.ts` (`resolveSleepInBed`: alive, the cell within block reach, a bed there → this world's entry, logged `set`), `bed-spawn.ts` (`resolveBedSpawn`: the bed still standing → beside it; gone → forgotten and logged `bed_missing`), `bedside-spawn.ts` (`findBedsideSpawnPosition`: foot, then either side, then head — the first where the body stands no more than a step above the ground the bed itself stands on (not its cell's floor: on smooth ground a bed rests in the cell its ground rounds down into) — else on the bed), `spawn-point-log.ts`. |
| `GameState/player-lifecycle/` | `schedule-player-spawn.ts` `schedulePlayerSpawn`: a resume position first (a rejoin, a dungeon's way out), then the bed (`bedSpawnLocation`), then the world's spawn. The join (`join-player.ts`) restores the list and logs `restored` when there is a bed here. |
| wire | `sleepInBed { position }` (world interaction); `spawnPointUpdated { world, position \| null, reason: set \| bed_missing \| restored }` to the player alone (the builder's spawn point log, drained after the inputs and after the simulation — `game-tick.ts`, `broadcast-spawn-points.ts`). |

Beds work whatever the world's building setting (making one yours changes
no block). Nothing clears a spawn point but breaking its bed (found on the
next spawn) or making another bed in that world yours.

**Client.** Right click on a bed, whatever is held, after the chest and the
stations (`game/beds/bed-right-click.ts`, `bed-controls.ts`); the crosshair
says "Right click to set your spawn point" — or "Your bed" on the one that
is (`useSpawnPointStore`, cleared with the world session).
`hooks/useHandleSpawnPointEvents.ts` plays `spawn_point_set` and toasts on
`set`, toasts on `bed_missing`. The shape is
`game/world/blocks/bed-block-appearance.ts` (an oak frame, a tall
headboard to the north, a wool mattress and pillow, a red quilted blanket
turned down at the foot), placed like the chair, wet like cloth; in the
hand it is a little smaller than a block and turned side-on
(`items/held-block-dimensions.ts`: `HELD_BED_SIZE`, `HELD_BED_LIFT`,
`HELD_BED_YAW`).

Tests: common `GameState/ShepherdingAndBeds.test.ts`, `Dyes/Dyes.test.ts`;
game server `game-loop/GameTickShepherding.test.ts`; server
`character-state-row-mapping.test.ts`; client `game/beds/`,
`game/shearing/`, `hud/inventory/inventory-menu-selection.test.ts`,
`world/blocks/bed-block-appearance.test.ts`, `world/mobs/sheep-fleece.test.ts`,
`world/textures/wool-sprites.test.ts`.
