---
name: inventory-and-items
description: Lorahworld's items and inventory — the item type registry (ids, icons, use actions, stack sizes, ability slots), the iron sword and the iron battleaxe, the stone axe and the stone pickaxe, food and the health regeneration it starts (berries, meat, honey, and the campfire's home cooking — bread, berry tarts, pumpkin pie, mushroom stew, roast meat, honey cakes), the server-authoritative inventory and its slot operations, the inventory log and inventoryUpdated snapshots, dropped items (block drops, throwing, pickup, expiry), the hotbar and the inventory menu, held item 3D models and grip, the pocket-swap equip animation and sound, and the equipment system (wearable clothing and armour items — the knit cap, tunics, the wizard's robe, boots, the iron helmet, cuirass, greaves and boots — armour's Defense bonuses in combat and on the character sheet, equipment slots, the starter outfit, equipping and unequipping, the inventory menu's equipment panel, the dresses, skirts and blouses — tutus, ruffles, sundresses, gowns — and the hair accessories — headbands, bows, ribbons, the flower crown, the tiara, the princess crown — and fabric prints on clothes). Use when the user mentions items, clothing, a shirt, hat or armour, dresses, skirts, gowns, tutus, bows, ribbons, headbands, crowns or tiaras, fabric patterns or prints, equipment slots, wearing or equipping gear, an item type, food, eating, berries, meat, health regeneration, the inventory, the hotbar, slots or stacks, equipping, dropping or picking up items, drop tables, held item models, or the equip swap animation.
---

# Inventory & items

Shared code: `packages/lorahworld-common/src/Inventory/` (`@lorahworld/common/Inventory`).

| File | Role |
| --- | --- |
| `ItemTypeId.ts` | Ids: the clothes `cloth_shirt`, `cloth_pants`, `cloth_shoes`, `leather_tunic`, `straw_hat`, `wizard_hat` and (appended at the end of the id list) the rest of the legwear — `cloth_shorts`, `leather_trousers`, `flared_trousers`, `pleated_skirt`, `cloth_skirt`, `long_skirt` — (grouped in `clothing-item-types.ts`; see "Equipment" below), `tree_stick` (melee, but stacking to 64 — sticks are mostly a crafting material, split four from a log by hand), `stone_axe` (melee *and* a tool: chops wood 4×, foliage 2× — crafted at a workbench, see `crafting-and-potions`), `fire_staff` / `water_staff` / `wind_staff` / `earth_staff` (spell foci, one per elemental school), `healing_staff` (the life-magic focus: left click casts the healing orb, right click the self-mend) — every staff holds two of its school's taught spells (`ability_slots`) —, `iron_sword` and (appended at the end of the id list) `iron_battleaxe` (grouped in `weapon-item-types.ts`: the sword slashes with the `sword_slash` strike, trains swordsmanship and holds two of its techniques, goblins drop it 5% of the time; the battleaxe cleaves with the `cleave` strike, trains axemanship and holds two of its techniques — a weapon, not a tool: no mining speeds, so it never chops —, goblins drop it 3% of the time and a castle's treasure chest 30%), the block items `dirt_block` … `portal_block`, `tall_grass`, the flowers `flower`, `rose`, `tulip`, `sunflower`, `daisy`, `bluebell` and (appended at the end of the id list) `poppy`, `lavender`, `dandelion`, `cornflower`, `orchid`, `lily`, `edelweiss`, `nightshade` (grouped in `flower-item-types.ts`), `stones`, `bush`, `berry_bush`, the climate blocks `snow_block`, `ice_block`, `gravel_block`, `cactus`, `dead_bush`, the logs `pine_log`, `acacia_log`, `jungle_log`, `cherry_log`, `dead_log`, the leaves `pine_leaves`, `acacia_leaves`, `jungle_leaves`, `cherry_leaves`, the birch's `birch_log` / `birch_leaves`, the boulder rock `mossy_stone_block` / `sandstone_block`, the undergrowth `fern` and `mushroom` (grouped in `undergrowth-item-types.ts`), the autumn forests' `maple_log`, `maple_leaves`, `aspen_log`, `aspen_leaves` and `pumpkin` (grouped in `autumn-item-types.ts`; the pumpkin's icon is a sprite in `game/world/textures/autumn-sprites.ts`), the food `berries` and `meat` (the animals' loot — deer and turkeys always, rabbits sometimes; see `combat-and-mobs`), and the archery gear `hunting_bow`, `longbow` and `arrow` (grouped in `archery-item-types.ts`; see the `archery` skill), and the farming kit `hoe`, `wheat_seeds`, `wheat`, `honey` (food) and `bee_hive` (grouped in `farming-item-types.ts`; see the `farming` skill), and the dressed stone and the chest `stone_bricks`, `cobblestone`, `stone_stairs`, `stone_battlement`, `chest` (grouped in `masonry-item-types.ts`; quarried and looted from the abandoned castles — see `world-structures`), and the dungeons' blocks `dungeon_wall`, `barrow_stone`, `webbed_rock`, `forge_basalt`, `demonstone`, `demonstone_battlement`, `demonstone_stairs`, `drawbridge_planks`, `drawbridge_railing`, `royal_carpet`, `demon_banner`, `demon_throne` (grouped in `dungeon-item-types.ts`; each places its dungeon block and drops back when broken — never inside a dungeon, whose world disallows building, so for now they come from `/item` or a dungeon an admin opened with `/building`; their shaped icons are `game/world/textures/dungeon-sprites.ts`), and (appended last) the `torch` (grouped in `light-item-types.ts`: no use action — left click still mines bare-handed —, stacks to 64, lights the area round its holder through its `held_light`, see "Held lights" below; goblins drop 1–3 a third of the time and a castle storeroom chest holds 2–6 half the time, since players spawn with empty pockets, and two are twisted from a stick and kindling by hand; a resource, not gear, so a `keep_equipment` death spills it), and after it the crafting kit `workbench`, `alchemy_table` (block items placing the two crafting stations) and `glass_flask` (grouped in `crafting-item-types.ts`) and the potions `healing_potion` … `warding_potion` (grouped in `potion-item-types.ts`, one per entry of the potion registry; `use_action: { kind: "drink" }`, stacking to `POTION_MAX_STACK_SIZE` 16 — see `crafting-and-potions`), and (appended last) the cottage blocks `cherry_planks`, `birch_planks`, `hay_bale`, `bookshelf`, `woven_rug`, `flower_pot` (grouped in `cottage-item-types.ts`; block items placing the cottage blocks, see `voxel-blocks`) and `lantern` (grouped with the torch in `light-item-types.ts`: it places the `LANTERN` block *and* lights its holder's way, `LANTERN_LIGHT` — steadier and a little softer than a torch's), and the campfire's home cooking `bread`, `berry_tart`, `pumpkin_pie`, `mushroom_stew` (grouped in `cooking-item-types.ts`; food — see "Food and health regeneration" below), and (appended last) the village blocks `pine_planks`, `oak_stairs`, `thatch`, `thatch_stairs`, `clay_bricks`, `plaster`, `timber_frame`, `glass_window`, `barrel`, `oak_table`, `oak_chair` (grouped in `village-item-types.ts`; block items placing the village blocks, see `voxel-blocks` — their icons are `game/world/textures/village-sprites.ts`), the `stone_pickaxe` (melee *and* a tool like the axe: quarries stone 4×, earth 2× — `STONE_PICKAXE_MINING_SPEED`; knapped at a workbench like the axe; `StonePickaxeModel`, its icon `pixel-textures/stone-pickaxe-sprite.ts`) and two more dishes, `roast_meat` and `honey_cake` (with the others in `cooking-item-types.ts`; their icons in `textures/hearth-dish-sprites.ts`, their held models in `items/cooking/HearthDishModels.tsx`), and (appended last) the shepherd's kit `wool`, `shears` (the `shear` use action) and `bed` (grouped in `wool-item-types.ts`) and the ten dyes `red_dye` … `black_dye` (`dye-item-types.ts`, one per entry of `@lorahworld/common/Dyes`) — see the `wool-dyes-and-beds` skill —, and (appended last) the angler's `fishing_rod` and the fish `perch`, `trout`, `bass`, `salmon`, `pufferfish` (an alchemist's ingredient, not food), `moonfish` and `golden_carp` (grouped in `fishing-item-types.ts`) and the dish `grilled_fish` (with the cooking) — see the `fishing` skill. |
| `item-type-registry.ts`, `ItemTypeDefinition.ts` | `ITEM_TYPES`: display name, description, pixel-art `icon_path` under the client's `public/`, `use_action`, `max_stack_size` (tools and clothes 1, blocks and food 64), for tools an optional `mining_speed` (multiplier per block material — `STONE_AXE_MINING_SPEED`), for clothing a `wearable` definition (the equipment slot, whether it takes a dye, its default colour, and for armour `stat_bonuses`), and for light sources a `held_light` (`held-light.ts`). Food tuning (`BERRIES_HEAL_AMOUNT`, `BERRIES_HEAL_DURATION_SECONDS`, and the heartier, slower `MEAT_HEAL_AMOUNT`, `MEAT_HEAL_DURATION_SECONDS`) lives here too; the cooked dishes' beside them in `cooking-item-types.ts`. |
| `block-breaking.ts` | `getBlockBreakSeconds` / `getBlockBreakTicks` / `getMiningSpeedMultiplier`: a block's hardness divided by the held item's mining speed for its material (see the `voxel-blocks` skill, "Hardness and breaking"). |
| `ItemUseAction.ts` | `{ kind: "melee", strike_id? }` (the strike it makes, `swing` when omitted — see `combat-and-mobs`) \| `{ kind: "spell", spell_id, secondary_spell_id? }` (the optional second spell is cast on right click — the "use" hand — which is where a self-cast belongs) \| `{ kind: "place_block", block_type }` \| `{ kind: "consume", heal_amount, heal_duration_seconds }` \| `{ kind: "equip" }` (right click wears the item) \| `{ kind: "bow", bow_id }` (hold to draw, let go to loose — ammo comes from the inventory) \| `{ kind: "till" }` (a hoe: right click tills the ground) \| `{ kind: "plant", block_type }` (seeds: right click sows the crop on tilled soil) \| `{ kind: "study" }` (a grimoire, see `magic`) \| `{ kind: "drink", potion_id }` (a potion: right click drinks one through the same `consumeInventoryItem` as food — see `crafting-and-potions`) \| `{ kind: "shear" }` (shears: right click shears the aimed sheep — see `wool-dyes-and-beds`) \| `{ kind: "fish" }` (a fishing rod: right click casts at the aimed water, again reels in — see `fishing`) — what using the item does; the combat controls dispatch on this, never on the item id. Right click on a ripe crop or a full bee hive harvests it whatever is held (see `farming`). |
| `item-ability-slots.ts` | `IItemAbilitySlots` (`{ tree_id, count }`), the `ability_slots` of a weapon that can be taught its tree's ability skills, and `MAX_ITEM_ABILITY_SLOTS`. The bindings and every rule about them are the `skill-trees` skill's ("Weapon abilities"). |
| `item-attributes.ts` | What makes two stacks of a type differ — a dye (`color`) and a weapon's bound `abilities`: `getInventoryItemAttributes`, `haveSameInventoryItemAttributes`. Stacks only merge (`addItemToInventory`, `moveInventoryItem`) when they match, a partial take keeps them, and dropped items carry them (`spawnDroppedItem`'s `attributes`, from a throw or a death spill; pickup restores them), so a dyed shirt stays dyed and a taught staff keeps its spells. |
| `InventoryCapacity.ts` | `HOTBAR_SLOT_COUNT` (10), `INVENTORY_CAPACITY` (40 = hotbar row + three backpack rows; the hotbar is the first ten slots of one inventory). |
| `IInventory.ts`, `IInventoryItem.ts`, `InventoryItemSchema.ts`, `createInventoryItem.ts` | An item is a *stack* with `quantity`, and — on a dyed wearable — an optional hex `color`, and — on a weapon with ability slots — the ability skill ids bound to it (`abilities`, unique, at most `MAX_ITEM_ABILITY_SLOTS`). |
| `inventory-slots.ts` | Every slot operation both sides share (unit tested): `addItemToInventory` (tops up matching stacks hotbar-first, reports what did not fit), `moveInventoryItem` (move / merge / swap), `removeFromInventorySlot` (splits partial takes). |
| `container-transfers.ts`, `container-slot-moves.ts` | Moving stacks between a container's slots (a chest's `contents` — or a barrel's, a ten-slot container block that opens in the same dialog, titled by its block's name; see `voxel-blocks`) and an inventory: `takeFromContainer`, `storeInContainer`, `takeAllFromContainer` — pure, attributes kept, matching stacks topped up first, the rest left where it was —, and onto a chosen slot (the chest dialog's drag and drop): `takeFromContainerInto`, `storeInContainerAt`, `moveContainerItem` (container slot to container slot) — like `moveInventoryItem`, the stack moves into an empty slot, tops up a matching one (the rest stays behind) or swaps with anything else. The server's `chestTransfer` (`GameState/simulation/apply-chest-actions.ts`; `take` / `store` with an optional `to_slot`, `take_all`, and `move` within the chest, which logs no `inventoryUpdated`) applies them, rewrites the chest in place (`setWorldBlockContents`) and logs `blockUpdated` (broadcast, persisted with the block) + `inventoryUpdated`. Breaking a chest spills its contents with their attributes (`apply-block-edit.ts`, `scatterDropsFromCell`'s `attributes`). |
| `seeded-inventory-item.ts` | `createSeededInventoryItem` / `seededUuid`: stacks minted from a seeded stream (id included, born at 0) — for loot the world generator puts in chests, which must come out the same every time a chunk is generated. |
| `InventoryLogEntry.ts` | The inventory log drained per tick. |
| `item-drops.ts` | The drop table shape both blocks and mobs roll: `IItemDropEntry` (item, chance, fixed or `[min, max]` quantity), `itemDropQuantityRange`, `rollItemDrops` (injectable roll). A mob type's `loot` is one (see `combat-and-mobs`). |
| `block-drops.ts` | Drop tables: every block drops a block item back — itself, or per `BLOCK_DROP_REPLACEMENTS` a substitute (a berry bush drops `berries`, `BERRY_BUSH_BERRY_DROP_RANGE` = 1–4 rolled uniformly, plus the bare `bush`, so berries are a finite world resource rather than farmed by replanting); leaves additionally shed a `tree_stick` a quarter of the time, tall grass `wheat_seeds` an eighth of the time (`TALL_GRASS_SEED_DROP_CHANCE`), and tilled soil drops nothing (`BLOCK_TYPES_DROPPING_NOTHING`). Quantities are a number or an inclusive `[min, max]` (`blockDropQuantityRange`). The staves and the `berry_bush` item have no drop source (admin `/item` command). |
| `DroppedItem.ts` | Dropped item tuning (pickup radius/delays, lifetime, gravity, pop/throw speeds, rest/friction, the `DEATH_DROP_*` pop and delay of a killed player's stacks) and the `dropped_items` state schema. |
| `equipment.ts` | `isEquipmentItemType`: gear (the `melee`, `spell`, `bow`, `equip`, `till`, `shear` and `fish` use actions — weapons, tools, spell foci, clothing, the hoe) versus resources (blocks, food, anything without a use action), derived from the registry so a new staff, tool or garment is gear for free. |
| `../Equipment/` (`@lorahworld/common/Equipment`) | The equipment system — see "Equipment" below. |
| `death-drops.ts` | `selectInventorySlotsDroppedOnDeath(slots, rule)`: the occupied slots a world's `inventory_on_death` rule spills (none / all / the resources). Pure. |
| `../GameState/simulation/apply-death-drops.ts` | `dropInventoryOnDeath`: turns those slots into drops popping out of the body — see "Death" below. |
| `../GameState/simulation/apply-inventory-actions.ts` | `moveInventoryItem` / `dropInventoryItem` resolution. |
| `../GameState/simulation/apply-consume-item.ts` | `consumeInventoryItem` resolution (`resolveConsumeInventoryItem`) and the per-tick `regeneratePlayerHealth` step — see "Food" below. |
| `../GameState/simulation/dropped-items.ts` | Drops spawn with an `origin` — `block`, `thrown`, `death`, `loot` (a slain mob's, `apply-mob-loot.ts`) or `projectile` (a missed arrow where it landed) — which picks their pop and pickup delay. `simulateDroppedItems` (gravity down to the floor beneath the drop — terrain and solid blocks as they stand (`floorHeightBelow`, `physics/collision/point-queries.ts`), so a drop under a lintel or in a tunnel lands on its floor, not on the roof; a block placed in a resting drop's cell lifts it; a wall stops a sliding drop rather than lifting it on top —, friction to rest, expiry; only moved drops are logged) and `collectDroppedItems` (drops past `pickup_ready_tick` go to living players within `DROPPED_ITEM_PICKUP_RADIUS`; partial fits shrink the drop). |
| `../tests/giveInventoryItem.ts` | Test helper for seeding an inventory. |

Tests: `Inventory/*.test.ts`, `GameState/DroppedItems.test.ts`,
`GameState/Overhangs.test.ts` (drops under a lintel and against a wall),
`GameState/ConsumeItems.test.ts`,
`packages/lorahworld-game-server/src/game-loop/GameTickItems.test.ts`.

## Equipment

Clothing and armour are **worn items**, kept apart from the
inventory's slots Minecraft-style: worn gear takes no pocket space and a
`keep_equipment` death never spills it. Everything about it is data in
`packages/lorahworld-common/src/Equipment/`:

| File | Role |
| --- | --- |
| `EquipmentSlotId.ts` | `equipmentSlotIds` (`head`, `torso`, `legs`, `feet`) and `EQUIPMENT_SLOTS` (display name + description per slot). The state schema, the inventory menu's equipment panel and the editor's try-on walk this list; a new slot (a back for a cape) is an entry here plus items that name it. |
| `WearableDefinition.ts` | What sits on an item type's `wearable`: its `slot`, `tintable` (a dyed instance carries a `color`, the client draws it in that; otherwise `default_color`), and an optional `stat_bonuses` (`Partial<Record<PlayerStatId, number>>`) for armour — the iron helmet, cuirass, greaves and boots raise Defense (+2, +3, +2, +1). |
| `equipment-stat-bonuses.ts` | `getEquipmentStatBonuses(equipment)` (the worn pieces' `stat_bonuses`, summed) and `applyEquipmentStatBonuses(stats, equipment)` (a copy of the stat block with them added, clamped): `getPlayerStatsForCombat` runs every combat formula on it, so a full iron set (+8 Defense on the base 10) takes a hit down to about 55% (`GameState/ArmourInCombat.test.ts`). The stored, persisted block is what the character earned; the character sheet (`InventoryStatsPanel`) shows the bonus beside it (`+8`). |
| `EquipmentLoadout.ts` | `EquipmentLoadout`: per slot `{ item_type_id, color? }` or null — the least the client needs to draw an outfit. A player's `EquipmentState` items are a superset (real stacks with ids); a mob type's fixed `equipment` is written directly as a loadout. |
| `EquipmentState.ts` | `createEquipmentStateSchema(z)` (one nullable item stack per slot, strict), `EquipmentState`, `createEmptyEquipment`. In the game state as `player_equipment[uid]`. |
| `wearables.ts` | `getWearableDefinition`, `isWearableItemType`, `listWearableItemTypes(slot?)`, `getWornItemColor(worn)` (the dye, or the default colour). |
| `outfit-colors.ts` | `resolveOutfitColors(loadout)` → `{ shirt, pants, shoes }` (null = bare): the paint the rig's torso/arms, hips/legs and shoes take (worn trousers also get a belt). Head wear is geometry, not paint (the client's `game/equipment/wearable-models.ts`). |
| `starter-outfit.ts` | `STARTER_OUTFIT_ITEM_TYPES` (cloth shirt / pants / shoes), `createStarterLoadout(appearance)` (dyed the appearance's default `shirtColor` / `pantsColor` / `shoeColor` — those appearance fields are now *only* the default dyes) and `createStarterEquipment(appearance, now?, createId?)` (the same as real stacks). |
| `equipment-ops.ts` | Pure: `equipFromInventorySlot(slots, equipment, index)` (the wearable moves into its slot, whatever was worn there takes the vacated inventory slot; null for an empty slot or a non-wearable) and `unequipToInventory(slots, equipment, slot, to_slot?)` (into the asked-for empty slot or the first free one; null when there is no room — the item stays on). |
| `../GameState/simulation/apply-equipment-actions.ts` | `resolveEquipItem` / `resolveUnequipItem`: apply the ops to `player_inventories` + `player_equipment` and log `inventoryUpdated` (to the owner) and `equipmentUpdated` (to the world). |
| `../SocketEvents/EquipItemRequest.ts`, `UnequipItemRequest.ts`, `AnnouncePlayerEquipmentUpdatedEvent.ts` | The wire: `equipItem { inventory_slot }`, `unequipItem { equipment_slot, to_slot? }` (discrete action-queue inputs like a drop), and `playerEquipmentUpdated { uid, equipment }` — broadcast to the **whole world** whenever a player's gear changes (everyone sees everyone's clothes), and unicast per existing player to a joiner (`TInventoryLogEntry`'s `equipmentUpdated` with `to_uid`; the post-tick broadcast sends one snapshot per wearer and audience a tick). |

**First join.** `restoreJoinRecords(persisted, world_id, appearance)` grants
`createStarterEquipment(appearance)` to a character with nothing persisted
*and* to one whose persisted `equipment` is null (saved before equipment
existed), so nobody spawns naked; otherwise the saved gear comes back as
is. Equipment is snapshotted with the inventory on leave
(`PersistedCharacterState.equipment`, the `character_states.equipment`
column, migration `00017`). Mobs wearing the rig dress through the same
loadouts: `MobTypeDefinition.equipment` / `getMobEquipmentLoadout` (see
`combat-and-mobs`).

**Client.** `game/stores/useEquipmentStore.ts` (uid → `EquipmentState`,
fed by `game/hooks/useHandleEquipmentEvents.ts`, cleared on `playerLeft`);
`CharacterModel`'s `equipment` prop paints the rig (see
`character-and-camera`, "Dressing the rig"); right click with clothing in
the hotbar sends `equipItem` (`useCombatControls`); the inventory menu's
`InventoryEquipmentPanel.tsx` is the equipment doll (pick a wearable up in
the grid and click its slot to wear it, click a worn item to take it off —
the pure `equipment-menu-selection.ts` decides which — or drag a wearable
onto its slot, and a worn item off onto an empty inventory slot; see
`inventory-drag.ts` in the HUD table below); `ItemSlotContents`
tints a dyed item's grey icon its colour (a CSS mask under a multiplied
image); `WearableItemModel.tsx` is the held model of clothing (a hat shrunk
to hand size, a folded bundle for the rest). Icons are the greyscale
sprites in `game/world/textures/clothing-sprites.ts` (the legwear beyond
the cloth pants in `legwear-sprites.ts`, the outfit pieces and the iron
armour in `outfit-sprites.ts` — the armour and boots in their own iron and
leather palettes; the dyeable greys are `cloth-palette.ts`), rendered by
`scripts/render-item-icons.ts` (it rewrites every icon; keep only the new
files if the old ones come out byte-different but pixel-identical). How a
piece is cut is the client's: legwear — trousers of a fit and length,
plated greaves, or a skirt — in `game/equipment/legwear-styles.ts`, torso
pieces — sleeves, a hem below the belt, a plate cuirass — in
`torso-wear-styles.ts`, footwear — shoes or a boot shaft, cloth or iron —
in `footwear-styles.ts` (see `character-and-camera`, "Dressing the
rig").

**The wearables.** The first clothes (`clothing-item-types.ts`): the cloth
shirt, pants and shoes, the leather tunic, the straw and wizard's hats,
the shorts, leather and flared trousers and the three skirts. More
(`outfit-item-types.ts`, listed in `CLOTHING_ITEM_TYPE_IDS` too): the knit
cap, the cloth tunic, the wizard's robe (the evil wizards wear one), leather
boots, and the iron armour. The armour and boots come from loot — castle
treasure, dungeon hoards, the full set in the Demon King's hoard — and the
cap, tunic and boots from castle storerooms; the knit cap is also knitted
by hand from sheared wool, but nothing crafts the rest yet (there is no
iron or leather to craft from). Every piece that takes a dye (`tintable`)
can be dyed by the player — carried or worn — with a dye from the
inventory menu (`dyeItem`; see the `wool-dyes-and-beds` skill). The dresses, skirts and blouses
(`dress-item-types.ts`, `DRESS_ITEM_TYPE_IDS`): the tulle tutu, the tiered
ruffle skirt, the polka-dot, gingham and sweetheart (heart print) skirts, the
sundress and the strawberry sundress, the gingham picnic dress, the floral tea
dress, the frilly party dress, the princess ball gown, the starlight gown, the
puff-sleeve blouse and the candy-stripe top — a dress is a torso piece with a
hem, like a robe. The pieces worn in the hair (`hair-accessory-item-types.ts`,
`HAIR_ACCESSORY_ITEM_TYPE_IDS`, head slot): the headband, the hair bow, the
polka-dot bow, the hair ribbon, the flower crown, the jeweled tiara and the
princess crown. Where they come from: a castle storeroom chest's picks "a
pretty frock" and "a ribbon or bow", castle treasure's "a princess's finery"
(the crown, the tiara and the two gowns), and the flower crown is woven by
hand from six flowers (the `clothing` crafting category — see
`crafting-and-potions`); `Equipment/FabricPattern.test.ts` pins that every
one can be found or made.

**Prints.** A wearable may carry a `pattern`
(`Equipment/FabricPattern.ts`: `fabricPatternIds` — `polka_dots`,
`gingham`, `candy_stripes`, `hearts`, `stars`, `florals`, `strawberries` —
`FABRIC_PATTERNS` with their names, and `IWearablePattern { pattern_id,
accent_color, detail_color? }`): the motif in its own colours over the
piece's colour (its dye on a tintable piece). `getWornItemPattern(worn)`
reads it. The printed pieces are fixed-colour (their icons are drawn in the
print — `printed-sprite.ts` fills a silhouette's cloth texels from
`fabricIconRole`); the plain ones take a dye. How a print is drawn is the
client's (`game/equipment/fabric/`, see `character-and-camera`, "Prints").
The wiki's item page shows the slot, dye and print of every wearable.

**Adding a wearable:** add the item id (to `itemTypeIds`, at the end, and to
its group's id list — `OUTFIT_ITEM_TYPE_IDS`, `DRESS_ITEM_TYPE_IDS` or
`HAIR_ACCESSORY_ITEM_TYPE_IDS`) and an entry in that group
(`use_action: { kind: "equip" }`, `wearable: { slot, tintable,
default_color, pattern? }`), a sprite in its group's sprite file
(`outfit-sprites.ts`, `skirt-sprites.ts` / `dress-sprites.ts`,
`hair-accessory-sprites.ts`; re-run the icon script), a held model line in
`HeldItemModel.tsx`, and — for a head item — a model, `top_y` and `covering`
in `game/equipment/wearable-models.ts` (the covering is the inside of the
hat's crown: the wearer's hair is tucked into it so nothing pokes through —
or `null` for a piece worn *on* the hair, fitted over it instead; see
`character-and-camera`) — and, for a legs item, its cut in `LEGWEAR_STYLES`
(`game/equipment/legwear-styles.ts`: trousers with a `fit` and a `hem`, or a
skirt with a `hem`, `flare`, optional pleats or folds, a hem trim and
`tiers`; the registry test fails without one) — for a torso item, its cut
in `TORSO_WEAR_STYLES` (`game/equipment/torso-wear-styles.ts`: `sleeves`
— none, short, puff, long —, an optional `hem` hung like a skirt, `plate`,
`neckline`, `sash`, `dress`), for a feet item in `FOOTWEAR_STYLES`
(`footwear-styles.ts`: the boot `shaft`, `metal`) — both registry tests
fail without one. For armour, give the wearable `stat_bonuses`. It is
admin-`/item`-only until a drop table or a first-join grant offers it.

## Food and health regeneration

Eating is the `consume` use action (drinking a potion, the `drink` action,
rides the same request — see `crafting-and-potions`). Right click with food equipped sends
`consumeInventoryItem` (slot + timestamp; uid stamped by the server), a
discrete action-queue input like a drop. `resolveConsumeInventoryItem`
takes one from the stack and writes a `health_regen` record
(`{ remaining, per_tick }`, `ServerPlayerState.ts`) onto the player: the
item's `heal_amount` spread evenly over `heal_duration_seconds` of ticks.
It is ignored — the food kept — for dead players, non-food slots, and a
player already at full health. Eating again while an effect runs *stacks*:
the amounts add and the faster rate wins (`stackHealthRegen`), so nothing
is wasted and nothing heals in one gulp. `regenerateHealth()` in the
builder (called by the tick right after `regenerateMana`) pays the effect
out per living player, capped at `max_health`; healing that would overflow
is forfeited with the effect, and a respawn's fresh player state carries no
effect. The tick's `playerStateUpdated` carries `health_regen_remaining`
while an effect runs; the HUD health bar (`hud/health-bar.ts`,
`PlayerInfoPanel.tsx`) draws a pulsing ghost ahead of the fill for it. The
client plays the `eat_food` sound and the `casting` one-shot on a bite and
paces bites locally; the server is the authority on everything else.

**Home cooking** (`Inventory/cooking-item-types.ts`): dishes cooked over a
campfire from what a farm and the woods give (`Crafting/recipes/cooking-recipes.ts`,
the crafting dialog's Cooking tab — the campfire opens on it): `bread`
(3 wheat; 30 over 5 s), `berry_tart` (3 berries, wheat and honey make two;
50 each over 5 s), `pumpkin_pie` (a pumpkin, 2 wheat and honey make three
slices; 55 each over 8 s — the heartiest) and `mushroom_stew` (3 mushrooms;
40 over 7 s). A dish mends more than its ingredients eaten raw
(`Crafting/CozyRecipes.test.ts` holds every recipe to it). Their held
models are `items/cooking/CookingModels.tsx`, their icons
`game/world/textures/cooking-sprites.ts`, both in the colours of
`textures/cooking-palette.ts`.

## The inventory is server-authoritative

`player_inventories` (uid → `{ slots }`) in the game state is written on
`joinGame` from the character's persisted state (see "Persistence across
leave and join" below) — a character that has never played spawns with
empty pockets and everything comes from the world — and dropped on leave,
after being snapshotted for persistence. The builder logs *what* changed; the post-tick broadcast (`post-tick-broadcast/broadcast-inventory-log.ts`)
reads the final inventory out of state and unicasts one `inventoryUpdated`
snapshot per changed inventory to its owner's room. The client store
(`game/stores/useInventoryStore.ts`) mirrors the latest snapshot plus the
locally selected hotbar slot — there is no optimistic inventory edit.
`placeBlock` names the equipped `inventory_slot`; `apply-block-edit.ts`
refuses placement unless that slot's item places the requested block type
and takes one on success.

Drops: breaking a block pops its drops out of the cell with scatter;
`dropInventoryItem` (Q drops one of the equipped item; the menu drops one or
a picked stack) throws forward from chest height. Broadcast through
`droppedItemUpdated` (also the catch-up snapshot for joining players) and
`droppedItemRemoved` (naming who picked it up, or expired). Client:
`game/stores/useDroppedItemsStore.ts`, `game/world/items/DroppedItemsRenderer.tsx`
(the item's held model hovering and spinning; dead-reckoned while flying,
pinned once resting).

## Death

What a killed player's pockets do is a per-world rule, `inventory_on_death`
(`WorldDefinition.ts`: `keep_all`, the default and how every world always
behaved; `drop_all`; `keep_equipment` — resources spill out, gear stays).
The rule lives in the world's `worlds` row and game state and is switched
live by the admin `/ondeath` (plumbing in the `worlds-and-admin` skill).
The spill itself happens the moment the killing blow lands, whatever dealt
it: `damagePlayer` (a swing, a spell, a mob, a projectile) and
`resolveSuicide` fire the optional `onPlayerKilled` hook on
`IApplyDamageOpts` (`combat-simulation-opts.ts`) right after recording
`player_last_death`, and the builder's `combatSimulationOpts()` wires it to
`spillInventoryOnDeath` → `dropInventoryOnDeath` (`apply-death-drops.ts`):
`selectInventorySlotsDroppedOnDeath` picks the slots, each occupied one
becomes a single drop of the whole stack (`spawnDroppedItem` with
`origin: "death"`, `dropped_by_uid` the victim) popping out of the body at
`DEATH_DROP_RELEASE_HEIGHT` (scaled by character height) with
`DEATH_DROP_POP_SPEED` / `DEATH_DROP_SCATTER_SPEED`, collectable by anyone
after `DEATH_DROP_PICKUP_DELAY_SECONDS`, and the emptied slots go out as
one `inventoryUpdated`. Doing it on the blow rather than in a per-tick pass
means the body is still where it fell, no respawn can have intervened, and
a dead player is never spilled twice (the damage helper ignores corpses).
The dead player's persisted snapshot (below) is therefore post-spill, and a
respawn brings nothing back. Tests: `Inventory/death-drops.test.ts`,
`GameState/InventoryOnDeath.test.ts`,
`packages/lorahworld-game-server/src/game-loop/GameTickDeathDrops.test.ts`.

## Persistence across leave and join

A character keeps their inventory, stat block, vitals and position across a
leave and a rejoin, a world swap, and a server restart. Shared shape:
`player/persisted-character-state.ts` (`PersistedCharacterState`:
`inventory`, `stats`, `vitals: { health, mana } | null`,
`location: { world_id, position } | null` — both null when the character
was dead or mid-respawn on the way out, so they come back as a fresh spawn
with their things). Pure halves in `GameState/player-persistence.ts`:
`snapshotPlayerState` (what `leaveGame` records before deleting the player,
drained by `drainPlayerStateSnapshots`), `snapshotAllPlayerStates` (the
worker calls it on the state the loop stops on, so a world deletion or a
graceful shutdown saves everyone still inside), and `restoreJoinRecords`
(what `joinGame` writes: the inventory and stats as saved, plus a
`player_resume_states[uid]` record — `GameState/PlayerResumeState.ts` —
that the first spawn consumes: `schedulePlayerSpawn` spawns at the saved
position when the location's `world_id` is this world, and
`spawnPlayerFromSchedule` restores the vitals capped at the maximums). The
server side (table `character_states`, the `persistPlayerStates` worker
message, the join waiting for the previous world's save) is in the
`game-server` skill. Tests: `GameState/PlayerPersistence.test.ts`,
`packages/lorahworld-game-server/src/game-loop/GameTickPlayerPersistence.test.ts`.

## Client HUD (`apps/lorahworld-client/src/game/`)

| File | Role |
| --- | --- |
| `hud/Hotbar.tsx`, `hud/inventory/ItemSlotContents.tsx` | First row of slots with icons and stack counts. |
| `controls/useHotbarKeyBindings.ts` | 1-9/0 (or click) equip a slot. |
| `hud/inventory/InventoryDialog.tsx` | The I-key menu (`useInventoryOpenStore` + `controls/useInventoryKeyBindings.ts`; frees the pointer lock, pauses hotbar/chat/combat/movement; I, a Close button or a click outside closes it and takes the lock back, Escape closes it like the chat and leaves the mouse free — see the menu dialogs row below). A grid of `InventoryMenuPanel`s: the "Character" sheet (`InventoryStatsPanel.tsx`) beside "Items" (`InventorySlotGrid.tsx`, backpack rows over the hotbar row); footer "Drop one" / "Drop stack" (`InventoryDialogFooter.tsx`). Every request it sends goes through `useInventoryMenuCommands.ts`. |
| `stores/menu-dialogs.ts` | The menu dialogs — inventory, skills, map, an open chest — as one notion (`MENU_DIALOG_STORES`): `isMenuDialogOpen(except?)` pauses movement (`useGameLoop`), combat, mining, the bow, the hotbar and ability keys and opening the chat, and keeps a dialog's key from opening over another; `wasMenuDialogToggledRecently` keeps the Escape that closes one from opening the game menu. A new dialog is one entry there. Every menu key (I, K, M, B, G, O, P, the touch row, a pad's buttons) goes through `controls/menu-dialog-toggles.ts`'s `toggleMenuDialog` (the pure `menuDialogToggleFor`: open its dialog, close its own — or one in `ALSO_CLOSES`, the inventory key closing an open chest — or nothing over another); closing with the key takes the pointer lock back (`requestGamePointerLock`, `controls/game-canvas-pointer-lock.ts`), as do the dialogs' Close buttons (`hud/dialog/GameDialogClose.tsx`) and a left click outside one (`GameDialogContent`'s `onInteractOutside`). Escape closes a dialog and leaves the mouse free: the browser locks the pointer only on a user gesture — a click or a key press other than Escape — even after the page released the lock itself (see `character-and-camera`). |
| `hud/chest/ChestDialog.tsx`, `stores/useChestDialogStore.ts`, `chests/` | A chest (any container block, `container_capacity`): right click on one within reach opens it whatever is held (`chests/chest-controls.ts`, run first by `useCombatControls`'s right click; rule in `chest-right-click.ts`), and `hud/chest/ChestTargetHint.tsx` says so under the crosshair. The dialog shows the chest's slots (read live from its block in `useBlocksStore`, kept current by `blockUpdated`) above the inventory grid; clicking a chest stack sends `chestTransfer take`, one of yours `store`, "Take all" `take_all` (`chests/chest-dialog-rules.ts`). Stacks can also be dragged, on the inventory menu's drag hook (`hud/chest/useChestDialogDrag.ts`; chest slots carry `data-chest-slot`): the pure `resolveChestDialogDrop` (`chests/chest-dialog-drop.ts`) makes a chest stack dropped on one of your slots a `take` with that `to_slot`, one of yours dropped on a chest slot a `store` with its `to_slot`, chest to chest a `move`, and your slot to your slot a plain `moveInventoryItem`. The inventory key (I) closes it as it closes the inventory, taking the pointer lock back (see the menu dialogs row). It closes itself when the chest goes, the player leaves reach or dies (`useChestDialogAutoClose.ts`). Server side: `GameState/simulation/apply-chest-actions.ts`. |
| `hud/inventory/inventory-menu-selection.ts` | Pure click-to-move: pick up on the first click, `moveInventoryItem` on the second. |
| `hud/inventory/inventory-drag.ts`, `useInventoryDrag.ts`, `useInventoryMenuDrag.ts`, `InventoryDragGhost.tsx` | Drag and drop, beside click-to-move — in the inventory menu and, through the same hook and ghost, the chest dialog (above). Slots mark themselves with `data-inventory-slot` / `data-equipment-slot` / `data-chest-slot`; `useInventoryDrag` (pointer events on `window`) turns a press into a drag only past `INVENTORY_DRAG_THRESHOLD_PX` — so a click stays a click —, finds the slot under the pointer with `elementFromPoint`, moves the portalled ghost without re-rendering (React state changes only when the slot under the pointer does) and swallows the click that follows a drop. The pure `resolveInventoryDrop` decides what a drop does: stack → slot is `moveInventoryItem` (move / merge / swap); wearable → its equipment slot is `equipItem`; worn item → empty slot is `unequipItem` with `to_slot`, → a wearable for the same slot swaps them (`equipItem` on that one); anything else — a chest slot included, since the menu shows none — is nothing (and is not highlighted). Drops resolve against the latest store snapshots; closing the menu abandons a drag. |
| `hud/inventory/InventoryAbilitiesPanel.tsx` | Under the item grid: the abilities of the picked-up weapon, else the held one — bind learned abilities, remove bound ones (see `skill-trees`, "Weapon abilities"). |
| `hud/abilities/AbilityBar.tsx` | Above the hotbar: the held weapon's own ability and its bound ones; R switches (see `skill-trees`). |
| `hooks/useHandleInventoryEvents.ts` | Applies `inventoryUpdated` / dropped item events. |

## Held item models (`game/items/`)

Each item type registers an R3F model (grip at origin, length along +Y):
`TreeStickModel.tsx`, `StoneAxeModel.tsx`, `SwordModel.tsx` (the iron sword: leather grip, brass guard and pommel, the blade's edges fore and aft; its measurements in `sword-dimensions.ts`), `BattleaxeModel.tsx` (the iron battleaxe: a long leather-wound ash haft, a crescent bit — its outline and honed edge extruded once and shared, `battleaxe-geometry.ts` — leading forward, a back spike and a top spike), `FireStaffModel.tsx`, `WaterStaffModel.tsx`, `WindStaffModel.tsx`, `EarthStaffModel.tsx`, `HealingStaffModel.tsx`, `WandModel.tsx` (every wand: one parametric shaft, grip, collar and tip — crystal, shard, orb, feather, pebble or bud, the shape its icon has — glowing through a `PooledPointLight`; colours from `wand-palettes.ts`, read straight off the icon palettes so the model always matches its icon), `GrimoireModel.tsx` (every grimoire: a closed book with covers, pages, spine, corner fittings, a clasp and its icon's emblem on both covers; `grimoire-palettes.ts`),
`TorchModel.tsx` (the torch: a wooden handle, a pitch-soaked wrapping and a self-lit teardrop flame — `torch-flame-geometry.ts`, a pale heart in an additive orange shell — that licks and sways; painted from its icon's palette in `game/world/textures/light-sprites.ts`; measurements in `torch-dimensions.ts`; its light is the hand's, see "Held lights" below),
`BlockItemModel.tsx` (every block item, bushes included), `BerriesModel.tsx`, `MeatModel.tsx` (a drumstick held by the bone; its icon is drawn from `game/world/textures/food-sprites.ts`), `bow/BowModel.tsx` (both bows — it animates its own string and nocked arrow from `HeldBowDrawContext`), `arrow/ArrowItemModel.tsx`; `HeldItemModel.tsx` picks by item type and
`HeldItemGrip.ts` holds the per-type grip (`getHeldItemGrip`): the item's
`forward_tilt_radians` from vertical at rest, plus the third-person **carry
pose** — `shoulder_raise_radians` and `elbow_bend_radians` the weapon arm
holds the item out with (the five staves share `STAFF_CARRY_POSE`, the wands and grimoires take theirs from `magic-item-grips.ts` — a wand like a short staff tilted forward, a book nearly upright before the chest —, the
melee tools — stick, stone axe, hoe — `MELEE_TOOL_CARRY_POSE`, and the
weapons of war — sword, battleaxe — `WEAPON_CARRY_POSE`, held at the
ready: the forearm level in front, the weapon angled up and forward; so
swapping within a group does not move the arm; the bows share `BOW_CARRY_POSE` and `BOW_FORWARD_TILT_RADIANS`; blocks and food use
the default with the arm hanging) — and `arm_swing_damping`, how much of
the stride's arm swing the carrying arm gives up (the long items' 0.85,
`LONG_ITEM_ARM_SWING_DAMPING`; 0 for the bows and the default). Tune how an item is held there. The
equipped item is attached to the hand joint inside the animated arm rig
(`SwappableHeldItem.tsx`, mounted by `CharacterModel/Arm.tsx`, so the
character editor preview gets it too), and in first person by
`FirstPersonHeldItem.tsx` (see `character-and-camera`; its sleeve is the
worn torso piece's colour).

**Other players' hands.** What a player holds is shared: the client says
which hotbar slot it holds (`selectHeldItem`, sent by
`hooks/useSyncHeldItemSelection.ts` on every switch and again when a world
session begins — `useJoinedWorldStore` changes after the server has queued
the join), and the world worker reads the item out of its *own* inventory
(`GameState/simulation/apply-held-items.ts`, state `player_held_items`:
slot + last announced item; a joiner holds slot 0 until their client says).
The hands are re-read once a tick after everything that moves items
(`refreshHeldItems`, last in the server's `simulate`), so a held stack used
up, thrown, swapped or picked up into the slot changes too. Changes log
`heldItemUpdated`; the post-tick broadcast sends one `playerHeldItemUpdated`
per player and audience a tick (a joiner is caught up on everyone holding
something). The client mirrors them in `stores/usePlayerHeldItemsStore.ts`
(`hooks/useHandleHeldItemEvents.ts`; cleared with the world session,
pruned on `playerLeft`) and `MultiPlayerRenderer` hands the item to the
remote rig — the swap animation, carry pose and any held light included.
Tests: common `GameState/HeldItems.test.ts`, server
`game-loop/GameTickHeldItems.test.ts`, client `usePlayerHeldItemsStore.test.ts`.

**Held lights.** An item type with a `held_light` (`Inventory/held-light.ts`:
colour, radius, intensity, decay, flicker — the torch's is `TORCH_LIGHT`, the lantern's `LANTERN_LIGHT`)
lights the area round whoever holds it. The light belongs to the *hand*,
not the model: `SwappableHeldItem` mounts `items/held-light/HeldItemLight.tsx`
beside the model, a `<PooledPointLight>` hung at the item's anchor
(`held-item-light-anchors.ts`: the torch's flame, the hand lantern's glass — `HELD_LANTERN_GLASS_Y`, its block miniature carried at `HELD_ORNAMENT_SIZE`, `items/held-block-dimensions.ts`) flickering
(`flame-flicker.ts`) and dimmed to 30% by day (`heldLightDaylightScale`
of the atmosphere frame's daylight). So the local player's hidden rig
lights the world in first person (the view model draws only the model —
one light per torch, never two), remote players' and mobs' torches light
too, and a dropped torch or the shader warm-up's lights nothing. A new
light source is an item with a `held_light`, a model and an anchor.

**The carry pose.** `Arm.tsx` wraps each animated arm group in an
unanimated "carry" group that the clips never target; the pure
`heldItemCarryPose.ts` (unit tested) turns the grip into rotations for the
shoulder group, the elbow group, and a third group at the hand that rotates
the item back so it keeps its configured tilt however far the arm is raised.
`useHeldItemCarryPose` eases the three every frame (`HELD_ITEM_CARRY_POSE_EASE_SECONDS`),
so equipping a staff raises the arm over the draw half of the pocket swap.
Clips compose on top of it — the walk swing carries the item — except those
with `carriesHeldItem: false` (`AnimationClipConfig`: jumping, attacking,
casting), whose share of the mixer's blend `useCharacterAnimations` reports
as `heldItemCarryWeight`; `CharacterModel` takes it as
`heldItemCarryWeightRef` and the pose fades out with the crossfade so a
swing or a cast plays from the rig's rest pose exactly as authored.

**Holding a long item steady.** A jog swings the arms hard with the elbows
bent near a right angle; laid on top of the carry pose, that swing turned a
carried sword back through its bearer's shoulder and head (and a staff or a
stick into the head on the petite build). So the same two carry groups also
take back the grip's `arm_swing_damping` share of the clip's swing: the pure
`getCarriedArmRotations(pose, clipShoulderX, clipElbowX)` reads the animated
shoulder and elbow groups' rotation (the `armGroupRef` / `lowerArmGroupRef`
`Arm` hands the hook) and sets each wrapper to `carry − d·clip`, so the arm
sits at `carry + (1 − d)·clip` and only sways; the damping is part of the
eased pose (`swingDamping`), so it fades with the carry weight through a
swing. It reads this frame's clip pose because the mixer runs at
`CHARACTER_TRANSFORM_FRAME_PRIORITY` (`useCharacterAnimations` and the
controller), ahead of the carry pose's default-priority frame.
`carried-item-clearance.test.ts` poses every long carried item
(`held-item-silhouettes.ts`: the sword and battleaxe as drawn, the tools and
staves as their shafts) on the `character/pose/` rig mirror through idle,
walk, jog, sprint, crouch and crouch-walk on every build and body type: the
sword and battleaxe never touch the bearer anywhere, the tools and staves
never the head, body, shoulders or arms — and with the damping taken away
the sword would.

**The pocket swap.** Changing the held item never pops the model: the pure
`heldItemSwap.ts` (unit tested) times a *stow* to the midpoint handoff and a
*draw* after it, pose shaped by `|cos(progress·π)|`; `beginHeldItemSwap`
starts from the top when something is held, straight at the handoff when the
hand is empty, and from the currently visible size when a swap interrupts
another. `useHeldItemSwapAnimation(itemTypeId)` runs it per frame and returns
the item type to *show* (lagging the request by the stow half) plus a group
ref it drives. The `equip_swap` sound is wired once at the inventory level
(`game/hooks/useHeldItemSwapSound.ts`, mounted by `GameLogicProvider`) rather
than in the hook, because both hands run the hook and the third-person rig
stays mounted under the first-person view model.

## Adding an item

1. Add the id to `ItemTypeId.ts` and its `ITEM_TYPES` entry (name, description, icon under `public/items` or `public/spells`, `use_action`, `max_stack_size` — `BULK_ITEM_MAX_STACK_SIZE` / `TOOL_ITEM_MAX_STACK_SIZE` from `stack-sizes.ts` — and `mining_speed` if it is a tool — a melee item with a `mining_speed` mines when aimed at a block and swings otherwise —, and `ability_slots` for a weapon that can be taught its tree's abilities). Weapons are grouped in `weapon-item-types.ts` (`WEAPON_ITEM_TYPES`; icons from `game/world/textures/weapon-sprites.ts`). Wands are grouped in `wand-item-types.ts` (spell foci with `spell_focus: WAND_SPELL_FOCUS`; the staves carry `STAFF_SPELL_FOCUS`) and the grimoires in `grimoire-item-types.ts` (`use_action: { kind: "study" }` — right click opens the skills dialog on the spell they teach; see the `magic` skill). The flower items are grouped in `flower-item-types.ts` (`FLOWER_ITEM_TYPES`, spread into `ITEM_TYPES`), the fern and mushroom in `undergrowth-item-types.ts` (`UNDERGROWTH_ITEM_TYPES`), the autumn forests' logs, leaves and pumpkin in `autumn-item-types.ts` (`AUTUMN_ITEM_TYPES`), the clothes in `clothing-item-types.ts` (`CLOTHING_ITEM_TYPES`; see "Equipment"). Icons derived from a sprite recipe (the decorations, the stone axe) are rendered by `scripts/render-item-icons.ts`.
2. Add its model in `game/items/` and register it in `HeldItemModel.tsx` (block items reuse `BlockItemModel`); add a grip (tilt, carry pose and arm swing damping) in `HeldItemGrip.ts` if the default carry does not suit it — and, for anything long enough to reach its bearer, its silhouette in `held-item-silhouettes.ts` so `carried-item-clearance.test.ts` checks it.
3. Give it a source: a crafting recipe (`@lorahworld/common/Crafting`, see `crafting-and-potions`), a drop table entry in `block-drops.ts` or in a mob type's `loot`, or it stays admin-only via `/item`. For food, set `use_action: { kind: "consume", ... }` and nothing else is needed: the controls, server resolution, HUD and wiki all dispatch on the action.
4. `/docs/items` documents it from the registry; the character editor's "Held item" selector previews it automatically.
