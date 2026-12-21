---
name: crafting-and-potions
description: Lorahworld's crafting and potion systems — the crafting recipe registry (materials, tools, building, decor, clothing — the flower crown —, stations, cooking, potions; ingredients of one item or a material group like "any log"), crafting by hand or at a station within reach (the workbench, the campfire — where home cooking is done —, the alchemy table — the station blocks), the server-authoritative craftItem request and its craft loop (ingredients taken backpack-first, output stored, stopping at the first craft that cannot be made), the crafting dialog (B, the touch menu's Crafting button, a right click on a station, the crosshair hint), the potion registry (status effects, healing over a moment, mana at once, each potion's colours), drinking a potion (the drink use action riding consumeInventoryItem, pointless draughts kept), the water breathing effect, glass flasks blown over a campfire, the alchemy skill tree (potency, duration, extra potions) trained by brewing, potions in loot chests, and the wiki's /docs/crafting page. Use when the user mentions crafting, recipes, cooking, decor recipes, village building recipes (thatch, clay bricks, plaster, windows, furniture), yard recipes (hedges, crates, woodpiles), cottagecore decor recipes (candles, quilts, picnic baskets, tea tables, trellises, picket fences), a workbench or crafting table, an alchemy table, brewing, potions, elixirs, draughts, flasks or bottles, drinking, healing or mana potions, water breathing, alchemy, ingredients, crafting stations, the crafting dialog, or adding a recipe, a station or a potion.
---

# Crafting and potions

**Crafting** turns what a player carries into something new: a recipe uses
up its ingredients and makes its output, by hand anywhere or only within
reach of the **station** it names. **Potions** are items brewed at the
alchemy table and drunk from the hotbar to lay status effects and restore
health and mana. Both are registries — a recipe, a station or a potion is
an entry, and the server, the dialog and the wiki walk them.

## Crafting (`packages/lorahworld-common/src/Crafting/`, `@lorahworld/common/Crafting`)

| File | Role |
| --- | --- |
| `CraftingStationId.ts`, `CraftingStationDefinition.ts`, `crafting-stations.ts` | `craftingStationIds` (`workbench`, `campfire`, `alchemy_table`) and `CRAFTING_STATIONS`: each station's name, description, the `block_types` that are it (`WORKBENCH`, the camps' `CAMPFIRE`, `ALCHEMY_TABLE`) and an optional `opens_on` — the tab the dialog opens on at it (the campfire's `cooking`; omitted, the category of the station's first recipe). `findCraftingStationForBlockType`. |
| `crafting-reach.ts` | `CRAFTING_STATION_REACH` (4) from the crafter's chest (`CRAFTING_REACH_ORIGIN_HEIGHT` above the feet) to a station block's cell centre — shorter than the block reach, so you stand at the bench. `findCraftingStationsInReach(position, blockTypeAt)`: the stations near feet at a position, in registry order — the server's check and the dialog's alike. |
| `CraftingMaterialGroup.ts` | Ingredients any of several items will do for: `logs` (every log), `kindling` (tall grass, a dead bush, a fern), `stone` (any stone block), `red_flowers`, `blue_flowers`, `flowers` (any flower — `FLOWER_ITEM_TYPE_IDS`), `yellow_flowers`, `purple_flowers`, `white_flowers` (the dyes' flowers), `planks` (any planks — a bed's frame), `fibre` (tall grass or wool — a fishing line), `raw_fish` (a perch, trout, bass or salmon — grilled at a campfire) and `leaves` (any tree's leaves — a hedge). A recipe asking for a group takes any mix of its items. |
| `CraftingCategory.ts` | `craftingCategoryIds` (materials, tools, building, decor, clothing, dyes, stations, cooking, potions) and their names: the dialog's tabs and the wiki's sections. Clothing (`recipes/clothing-recipes.ts`) is the flower crown woven by hand from six of any flowers and the knit cap knitted by hand from three wool — the other clothes come from loot, there is no cloth to sew yet. Dyes (`recipes/dye-recipes.ts`) are ground by hand from flowers and plants — see the `wool-dyes-and-beds` skill. |
| `CraftingRecipeId.ts`, `CraftingRecipeDefinition.ts` | `craftingRecipeIds` (on the wire as `craftItem.recipe_id`) and `ICraftingRecipeDefinition`: `category`, `station` (or null for by hand), `ingredients` (`{ item_type_id, quantity }` or `{ group_id, quantity }` — no two may accept the same item, and none may be the output), `output { item_type_id, quantity }`, and an optional `training { tree_id, experience }` (what each craft trains — every brew, alchemy). |
| `recipes/*.ts`, `recipe-registry.ts` | The recipes, grouped: `material-recipes.ts` (sticks from a log by hand; glass flasks from sand at a campfire), `tool-recipes.ts` (the stone axe, the stone pickaxe, the hoe and arrows at a workbench; torches by hand), `building-recipes.ts` (a campfire and oak planks — four from any log — by hand, cherry and birch planks — four from their own logs — by hand; the chest, stone bricks, cobblestone, stairs, battlements and the oak fence — three from two planks and two sticks — at a workbench), `decor-recipes.ts` (the cottage furnishings: a hay bale from six wheat by hand; a bookshelf from six oak planks, two woven rugs from three wool and a red flower, and a lantern from a torch, a glass flask and two sticks at a workbench; a flower pot fired from two dirt and any flower at a campfire), `cooking-recipes.ts` (home cooking at a campfire: bread, berry tarts, pumpkin pie, mushroom stew, roast meat from a cut of meat, two honey cakes from two wheat, honey and a berry — see `inventory-and-items`), `village-recipes.ts` (the village blocks, see `voxel-blocks`: building — pine planks from a pine log and two thatch from four wheat by hand; four clay bricks fired from two dirt and two sand at a campfire; at a workbench four plaster from a dirt, a sand and a wheat, two timber frames from two plaster and two sticks, oak stairs from six oak planks, thatch stairs from six thatch, two glass windows from two glass flasks and an oak plank, and a barrel from six oak planks — and decor: the oak table from three planks and four sticks and the oak chair from two planks and three sticks at a workbench, and the water fountain from four stone bricks, two cobblestone and a glass flask at a workbench), `cottage-decor-recipes.ts` (the cottagecore decorations, see `voxel-blocks`: by hand two candles from a honey and a wheat, a picnic basket from five wheat and a stick, two patchwork quilts from four wool and two flowers and two picnic blankets from three wheat and a red flower; at a workbench the pantry shelf from four oak planks, two glass flasks and two berries, the crockery dresser from four oak planks and two clay bricks, the tea table from two planks, three sticks and a clay brick, two rose trellises from four sticks and two roses, and — a building recipe — three white picket fences from two birch planks and two sticks), `yard-recipes.ts` (the yard blocks, see `voxel-blocks`: by hand two hedges from four of any `leaves` — building —, two woodpiles from two of any logs — decor — and, `woodpile_sticks`, four sticks back from a woodpile; two crates from four of any planks at a workbench), `fortress-recipes.ts` (the castle blocks that can be made, see `voxel-blocks`: at a workbench four mossy stone bricks from four stone bricks and a mossy stone block, a chiseled stone brick from two stone bricks, an arrow slit from one, and — decor — a weapon rack from three oak planks and four sticks; at a campfire four cracked stone bricks from four stone bricks; the portcullis, the heraldic banner, the suit of armour, ivy and cobwebs are only found, in the abandoned castles — worn armour is never an ingredient), `wool-recipes.ts` (the shears from two stones and a stick, and the bed from three wool over three of any planks, both at a workbench — see `wool-dyes-and-beds`), `dye-recipes.ts` (the dyes, by hand), `station-recipes.ts` (the workbench by hand, the alchemy table at a workbench), `potion-recipes.ts` (one brew per potion at an alchemy table, each from a glass flask — the greater healing potion from a healing one), `fishing-recipes.ts` (the fishing rod from three sticks and two `fibre` by hand, grilled fish from any `raw_fish` at a campfire, and a second water breathing brew from a pufferfish — see `fishing`). `CRAFTING_RECIPES`, `getCraftingRecipe`, `listCraftingRecipes`, `listCraftingRecipesInCategory`, `listCraftingRecipesAtStation`, `listRecipesMaking(item)`, `listRecipesUsing(item)` (groups included). |
| `crafting-ingredients.ts` | `getIngredientItemTypeIds`, `countIngredientInSlots`, `takeIngredientFromSlots` (the last slot first — the backpack before the hotbar, so the stack in hand goes last). |
| `craft-recipe.ts` | `craftRecipe(slots, recipe, count, { stations, extra_output_chance?, random?, now? })`: craft after craft — the station checked, the ingredients taken, the output stored (`addItemToInventory`) — stopping at the first that cannot be made and saying why (`TCraftRefusal`: `needs_station`, `missing_ingredients`, `no_room`); a rolled extra output is made only when it fits. `checkCraftRecipe`, `getMaxCraftCount` (room included, at most `MAX_CRAFT_COUNT` 64), `countCraftableFromIngredients`, `hasCraftingStation`. Pure. |

Tests: `Crafting/CozyRecipes.test.ts` (every dish cooked at a campfire and mending more than its ingredients raw, the decor recipes, the planks), `Crafting/Crafting.test.ts` (registry invariants — real items,
outputs within a stack, no overlapping ingredients, every potion brewed at
an alchemy table training alchemy, every station craftable; ingredients;
the craft loop; reach), `GameState/CraftingAndPotions.test.ts` (in the
world), server `game-loop/GameTickCrafting.test.ts`.

**The request.** `craftItem { recipe_id, count }`
(`SocketEvents/CraftItemRequest.ts`) is a world input like the inventory
ones — a world-interaction input, so a spectator's is dropped
(`GameModes/world-interaction-inputs.ts`) — wired through
`socket-handlers/world-inputs/craftItem.ts`, `WorldManager.forwardInput`, the
action queue and `process-inputs.ts` to the builder's `applyCraftItem` →
`GameState/simulation/apply-craft-item.ts` `resolveCraftItem`: alive,
stations from the world's blocks round the player
(`findPlayerCraftingStations`), `craftRecipe` with the alchemy tree's extra
potion chance for a potion output, then the new slots, `inventoryUpdated`
to the owner, and the recipe's `training` experience × crafts
(`grantSkillExperience` → `skillsUpdated`). Nothing changes when not one
craft can be made.

## Potions (`packages/lorahworld-common/src/Potions/`, `@lorahworld/common/Potions`)

| File | Role |
| --- | --- |
| `PotionId.ts`, `PotionDefinition.ts` | `potionIds` and `IPotionDefinition`: its `item_type_id`, name and description (no numbers — the wiki quotes them), `colors { light, mid, dark }` (the icon's and the held flask's liquid), `effects` (status effect grants laid on the drinker), `heal { amount, duration_seconds }` (paid out as the food regeneration, only far quicker) and `restore_mana` (at once). |
| `potions/*.ts`, `potion-registry.ts` | `restorative-potions.ts` (healing, greater healing, mana), `travel-potions.ts` (swiftness — haste, featherfall, water walking, water breathing), `battle-potions.ts` (stoneskin, might — empowered, warding — a barrier), `mystic-potions.ts` (clarity, shadows — concealed, glowing — lumen). `POTIONS`, `getPotionDefinition`, `listPotionDefinitions`, `findPotionForItemType`, `listPotionsLayingEffect`. |
| `alchemy-modifiers.ts` | `resolveAlchemyModifiers(skills)` → `{ potency_multiplier, duration_multiplier, extra_potion_chance }` (character modifiers `potion_potency`, `potion_duration`, `extra_potion_chance`, capped at `MAX_EXTRA_POTION_CHANCE`). Potency and duration are the *drinker's*, read when a potion is drunk; the extra potion chance the *brewer's*. |
| `potion-drink.ts` | `resolvePotionDrink(potion, modifiers)` (the effects with their duration multiplier, the scaled heal and mana) and `isPotionDrinkPointless(potion, vitals)`: a potion with no effect and nothing to restore (healing at full health, mana at full mana) is kept — one with an effect never is (a second refreshes it). |

The items are `Inventory/potion-item-types.ts` (`createPotionItemType`:
named after the potion, `use_action: { kind: "drink", potion_id }`,
`POTION_MAX_STACK_SIZE` 16; `POTION_ITEM_TYPE_IDS`, `isPotionItemType`)
and the kit `Inventory/crafting-item-types.ts` (`workbench`,
`alchemy_table` — block items placing the stations — and `glass_flask`).

**Drinking.** Right click with a potion sends `consumeInventoryItem` —
the same request as eating; `resolveConsumeInventoryItem` dispatches a
`drink` slot to `simulation/apply-drink-potion.ts` `drinkPotionFromSlot`:
one flask off the stack, the effects laid with the drinker as their source
(`grantPlayerStatusEffects`, stretched by the drinker's alchemy), the heal
stacked onto any regeneration (`health-regen.ts`), the mana added up to the
maximum. The client (`useCombatControls`) paces sips like bites, skips a
pointless one, plays `drink_potion` and the `casting` one-shot. The HUD's
status bar and the status visuals show a potion's effects like a spell's.

**Water breathing** (`water_breathing`, `StatusEffects/effects/player-buffs.ts`)
is the one effect only a potion lays: `breathesWater`
(`StatusEffects/combat-effects.ts`) makes `apply-drowning.ts` step the
breath as if above water (see `combat-and-mobs`, "Drowning and water").

**The alchemy tree** (`SkillTrees/trees/alchemy.ts`, category `crafting`,
training `brewing`): Potent Brews / Concentrated Draughts (potency),
Lasting Tinctures / Enduring Elixirs (duration), Bountiful Brewing /
Philosopher's Touch (extra potion chance). See `skill-trees`.

**Loot.** `Structures/loot/magic-loot.ts` `POTION_LOOT_PICK_ITEMS`: a castle
storeroom chest now and then holds a potion, a dungeon hoard often one or
two, the Demon King's always (picks appended after the existing ones, so
the earlier rolls of a seed are unchanged).

Tests: `Potions/Potions.test.ts`, `GameState/CraftingAndPotions.test.ts`
(drinking in the world), `GameState/Drowning.test.ts` (water breathing),
`StatusEffects/StatusEffects.test.ts` (every effect laid by a spell or a
potion).

## Client (`apps/lorahworld-client/src/game/`)

| File | Role |
| --- | --- |
| `stores/useCraftingDialogStore.ts` | `open`, `lastStateModification`, `requested_station`; `toggleCrafting`, `openAtStation`. A menu dialog (`stores/menu-dialogs.ts` entry `crafting`): frees the mouse, pauses the controls, one dialog at a time. |
| `controls/useCraftingKeyBindings.ts` | B toggles it (mounted by `HeadsUpDisplay`). The touch menu row's Crafting button (`hud/touch/TouchMenuBar.tsx`) does the same. |
| `crafting/station-right-click.ts`, `crafting/station-controls.ts` | A right click on a station opens the dialog at it, whatever is held — after the chest, before farming (`useCombatControls`); `describeCraftingStationTarget` is the crosshair hint ("Right click to craft" / "to brew") `hud/chest/ChestTargetHint.tsx` shows beside a chest's. `controls/release-pointer-for-dialog.ts` (shared with the chest) frees the mouse and swallows the trailing context menu. |
| `crafting/useCraftingStationsInReach.ts` | The stations near the local player, polled while the dialog is open (`findCraftingStationsInReach` over the blocks store and the predicted position). |
| `crafting/crafting-view.ts` | Pure: per recipe its output, each ingredient's have / need, its station and whether it is near, `max_crafts`, the refusal and the line the card shows; per category the craftable count; `pickCraftingCategory` (a station opens on its `opens_on` tab, else on its first recipe's); `describeStationsInReach`. Tested. |
| `hud/crafting/CraftingDialog.tsx`, `CraftingCategoryTabs.tsx`, `CraftingRecipeCard.tsx` | The dialog: category tabs badged with what can be made now, a card per recipe with Craft (Brew) and All ×N — each a `craftItem` (`GameServerConnection.craftItem`) with the `craft_item` / `brew_potion` sound; the cards re-render from the `inventoryUpdated` that answers. Disabled for the dead and for spectators. |
| art and sound | The station blocks' colours (`world/blocks/block-colors.ts`) and per-face pixel art (`world/textures/crafting-station-face-textures.ts`: a furniture sprite painted over a wood recipe — the workbench's tools and drawer, the alchemy table's jars, flasks and alembic — which `renderBlockFaceTexture` uses for them), the flask and potion icons (`world/textures/potion-sprites.ts`: one flask, empty for the glass flask, filled with each potion's `colors`) and the stations' icons (their side faces) — rendered into `public/items/` by `scripts/render-item-icons.ts` —, the water breathing icon (`world/textures/effect-sprites/survival.ts`) and its rising-bubbles visual (`world/effects/status/status-effect-visuals.ts`), the held flask (`items/PotionModel.tsx`, held by its base, palettes from `items/potion-palettes.ts` so it matches the icon, its liquid glowing faintly; `FLASK_GRIP` in `HeldItemGrip.ts`; the stations through `BlockItemModel`), and the `drink_potion`, `craft_item` and `brew_potion` synth recipes (`audio/crafting-sound-effects.ts`). |

The wiki's `/docs/crafting` page documents the stations, the material
groups, every recipe and every potion from the registries; item pages list
"Crafted from" / "Used in", and effect pages the potions laying them (see
`wiki-docs`).

## Recipes

**Add a recipe:** an id in `CraftingRecipeId.ts` and an entry in the right
`recipes/*.ts` (station or null, ingredients, output, `training` for a
brew). The dialog, the server and the wiki follow; the registry test checks
its items.

**Add a station:** an id in `CraftingStationId.ts`, an entry in
`crafting-stations.ts` naming its block(s) — a new block in
`Blocks/crafting-station-block-types.ts` with an item, a drop, a colour and
textures (see `voxel-blocks`) — and a recipe that makes it.

**Add a material group:** an id and an entry in `CraftingMaterialGroup.ts`.

**Add a potion:** an id in `PotionId.ts`, a definition in `potions/` (a
status effect it lays — a new one is the `magic` skill's recipe — or a
heal / mana), its item id in `Inventory/ItemTypeId.ts` (appended) and
`potion-item-types.ts`, and a brew in `potion-recipes.ts`; then re-run the
icon script (the sprite fills itself from the potion's colours).
