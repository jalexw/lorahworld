import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import { itemTypeIds, type ItemTypeId } from "./ItemTypeId";
import type { MiningSpeedTable } from "./block-breaking";
import { FLOWER_ITEM_TYPES } from "./flower-item-types";
import { UNDERGROWTH_ITEM_TYPES } from "./undergrowth-item-types";
import { AUTUMN_ITEM_TYPES } from "./autumn-item-types";
import { CLOTHING_ITEM_TYPES } from "./clothing-item-types";
import { ARCHERY_ITEM_TYPES } from "./archery-item-types";
import { WEAPON_ITEM_TYPES } from "./weapon-item-types";
import { FARMING_ITEM_TYPES } from "./farming-item-types";
import { MASONRY_ITEM_TYPES } from "./masonry-item-types";
import { DUNGEON_ITEM_TYPES } from "./dungeon-item-types";
import { WAND_ITEM_TYPES } from "./wand-item-types";
import { GRIMOIRE_ITEM_TYPES } from "./grimoire-item-types";
import { BIRD_ITEM_TYPES } from "./bird-item-types";
import { LIGHT_ITEM_TYPES } from "./light-item-types";
import { CRAFTING_ITEM_TYPES } from "./crafting-item-types";
import { POTION_ITEM_TYPES } from "./potion-item-types";
import { COTTAGE_ITEM_TYPES } from "./cottage-item-types";
import { COOKING_ITEM_TYPES } from "./cooking-item-types";
import { VILLAGE_ITEM_TYPES } from "./village-item-types";
import { FOUNTAIN_ITEM_TYPES } from "./fountain-item-types";
import { COTTAGE_DECOR_ITEM_TYPES } from "./cottage-decor-item-types";
import { FORTRESS_ITEM_TYPES } from "./fortress-item-types";
import { YARD_ITEM_TYPES } from "./yard-item-types";
import { WOOL_ITEM_TYPES } from "./wool-item-types";
import { DYE_ITEM_TYPES } from "./dye-item-types";
import { FISHING_ITEM_TYPES } from "./fishing-item-types";
import { STAFF_SPELL_FOCUS } from "./item-spell-focus";
import { BULK_ITEM_MAX_STACK_SIZE, TOOL_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export { BULK_ITEM_MAX_STACK_SIZE, TOOL_ITEM_MAX_STACK_SIZE };

/** Health one handful of berries restores, and how long the mending takes. */
export const BERRIES_HEAL_AMOUNT = 20 as const satisfies number;
export const BERRIES_HEAL_DURATION_SECONDS = 5 as const satisfies number;

/**
 * Health one cut of meat restores, and how long the mending takes: a
 * hunted meal is heartier than a handful of berries, and slower to eat.
 */
export const MEAT_HEAL_AMOUNT = 35 as const satisfies number;
export const MEAT_HEAL_DURATION_SECONDS = 8 as const satisfies number;

/**
 * How many times faster than a bare hand the stone axe breaks each block
 * material it is good for: wood above all, foliage a little.
 */
export const STONE_AXE_MINING_SPEED = {
  wood: 4,
  foliage: 2,
} as const satisfies MiningSpeedTable;

/**
 * How many times faster than a bare hand the stone pickaxe breaks each
 * block material it is good for: stone above all — quarrying stone for the
 * masonry, digging out a cellar — and packed earth a little.
 */
export const STONE_PICKAXE_MINING_SPEED = {
  stone: 4,
  earth: 2,
} as const satisfies MiningSpeedTable;

/**
 * How many of its school's spells a staff can be taught at once (bound
 * beside its own spell; see `@/ItemAbilities`).
 */
export const STAFF_ABILITY_SLOT_COUNT = 2 as const satisfies number;

/** Every item type in the game, keyed by its {@link ItemTypeId}. */
export const ITEM_TYPES: Record<ItemTypeId, ItemTypeDefinition> = {
  tree_stick: {
    item_type_id: "tree_stick",
    display_name: "Tree Stick",
    description:
      "A sturdy stick fallen from a tree, or split from a log by hand. Swings like a club, and goes into torches, tools and arrows.",
    icon_path: "/items/tree_stick.png",
    // A crafting material as much as a club, so sticks stack like one
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "melee" },
  },
  stone_axe: {
    item_type_id: "stone_axe",
    display_name: "Stone Axe",
    description:
      "A chipped flint head lashed to a stout haft. Swings like a club, and fells logs far faster than bare hands.",
    icon_path: "/items/stone_axe.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "melee" },
    mining_speed: STONE_AXE_MINING_SPEED,
  },
  stone_pickaxe: {
    item_type_id: "stone_pickaxe",
    display_name: "Stone Pickaxe",
    description:
      "A pointed flint head lashed crosswise to a stout haft. Swings like a club, and quarries stone — and digs packed earth — far faster than bare hands.",
    icon_path: "/items/stone_pickaxe.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "melee" },
    mining_speed: STONE_PICKAXE_MINING_SPEED,
  },
  fire_staff: {
    item_type_id: "fire_staff",
    display_name: "Fire Staff",
    description: "A gnarled staff crowned with an ember. Casts fireballs, and can be taught two more fire spells — press R to switch between them.",
    icon_path: "/items/fire_staff.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "spell", spell_id: "fireball" },
    ability_slots: { tree_id: "fire_magic", count: STAFF_ABILITY_SLOT_COUNT },
    spell_focus: STAFF_SPELL_FOCUS,
  },
  water_staff: {
    item_type_id: "water_staff",
    display_name: "Water Staff",
    description:
      "A smooth driftwood staff cradling a sphere of ever-swirling water. Casts waterballs, and can be taught two more water spells — press R to switch between them.",
    icon_path: "/items/water_staff.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "spell", spell_id: "waterball" },
    ability_slots: { tree_id: "water_magic", count: STAFF_ABILITY_SLOT_COUNT },
    spell_focus: STAFF_SPELL_FOCUS,
  },
  wind_staff: {
    item_type_id: "wind_staff",
    display_name: "Wind Staff",
    description:
      "A slender staff of pale ash, a restless breeze forever circling its tip. Casts wind gusts, and can be taught two more wind spells — press R to switch between them.",
    icon_path: "/items/wind_staff.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "spell", spell_id: "wind_gust" },
    ability_slots: { tree_id: "wind_magic", count: STAFF_ABILITY_SLOT_COUNT },
    spell_focus: STAFF_SPELL_FOCUS,
  },
  earth_staff: {
    item_type_id: "earth_staff",
    display_name: "Earth Staff",
    description:
      "A stout oaken staff clutching a chunk of raw bedrock in its roots. Casts rock blasts, and can be taught two more earth spells — press R to switch between them.",
    icon_path: "/items/earth_staff.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "spell", spell_id: "rock_blast" },
    ability_slots: { tree_id: "earth_magic", count: STAFF_ABILITY_SLOT_COUNT },
    spell_focus: STAFF_SPELL_FOCUS,
  },
  healing_staff: {
    item_type_id: "healing_staff",
    display_name: "Healing Staff",
    description:
      "A living willow staff, still in leaf, with a warm glow cupped in its crown. Left click sends a healing orb along your aim; right click mends your own wounds. Can be taught two more life spells for left click — press R to switch between them.",
    icon_path: "/items/healing_staff.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: {
      kind: "spell",
      spell_id: "healing_orb",
      secondary_spell_id: "mend",
    },
    ability_slots: { tree_id: "life_magic", count: STAFF_ABILITY_SLOT_COUNT },
    spell_focus: STAFF_SPELL_FOCUS,
  },
  dirt_block: {
    item_type_id: "dirt_block",
    display_name: "Dirt Block",
    description: "A humble clod of earth, ready to be placed on the block grid.",
    icon_path: "/items/dirt_block.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "DIRT" },
  },
  sand_block: {
    item_type_id: "sand_block",
    display_name: "Sand Block",
    description: "Sun-bleached sand from the beaches and deserts.",
    icon_path: "/items/sand_block.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "SAND" },
  },
  stone_block: {
    item_type_id: "stone_block",
    display_name: "Stone Block",
    description: "Quarried stone — the same rock the cliffs show beneath the dirt.",
    icon_path: "/items/stone_block.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "STONE" },
  },
  wood_block: {
    item_type_id: "wood_block",
    display_name: "Wood Log",
    description: "A rough-hewn log, the same timber forest trees grow from.",
    icon_path: "/items/wood_block.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "WOOD_LOG" },
  },
  leaves_block: {
    item_type_id: "leaves_block",
    display_name: "Leaves",
    description:
      "A rustling clump of oak foliage. Too flimsy to stand on — bodies pass right through.",
    icon_path: "/items/leaves_block.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "LEAVES" },
  },
  portal_block: {
    item_type_id: "portal_block",
    display_name: "Portal Block",
    description:
      "A shimmering gateway attuned to another world. Choose where it leads before placing it, then step in to travel.",
    icon_path: "/items/portal_block.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "PORTAL" },
  },
  tall_grass: {
    item_type_id: "tall_grass",
    display_name: "Tall Grass",
    description:
      "A tuft of wild grass, plucked from the plains. Plant it anywhere the ground looks too tidy.",
    icon_path: "/items/tall_grass.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "TALL_GRASS" },
  },
  // The flowers (flower, rose, tulip, ...) live in flower-item-types.ts.
  ...FLOWER_ITEM_TYPES,
  stones: {
    item_type_id: "stones",
    display_name: "Stones",
    description:
      "A pocketful of loose stones. Scatters onto the ground as a little pile you can step over.",
    icon_path: "/items/stones.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "STONES" },
  },
  bush: {
    item_type_id: "bush",
    display_name: "Bush",
    description:
      "A leafy shrub, roots and all. Plants as a bush you can push through — it grows no berries of its own.",
    icon_path: "/items/bush.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "BUSH" },
  },
  berry_bush: {
    item_type_id: "berry_bush",
    display_name: "Berry Bush",
    description:
      "A shrub heavy with ripe berries. Plants as a berry bush; breaking one yields its berries and the bare bush.",
    icon_path: "/items/berry_bush.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "BERRY_BUSH" },
  },
  snow_block: {
    item_type_id: "snow_block",
    display_name: "Snow Block",
    description:
      "Packed snow scooped from the tundra. Places as a cold white block that digs out in moments.",
    icon_path: "/items/snow_block.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "SNOW" },
  },
  ice_block: {
    item_type_id: "ice_block",
    display_name: "Ice Block",
    description:
      "A block of clear blue ice hewn from a frozen sea. Builds walls that glint in the sun.",
    icon_path: "/items/ice_block.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "ICE" },
  },
  gravel_block: {
    item_type_id: "gravel_block",
    display_name: "Gravel Block",
    description:
      "A block of loose grey shingle from a cold, stony shore. Paves a path that crunches underfoot.",
    icon_path: "/items/gravel_block.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "GRAVEL" },
  },
  cactus: {
    item_type_id: "cactus",
    display_name: "Cactus",
    description:
      "A spiny cactus segment cut from a desert column. Plants as a solid green block — mind the spines.",
    icon_path: "/items/cactus.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "CACTUS" },
  },
  dead_bush: {
    item_type_id: "dead_bush",
    display_name: "Dead Bush",
    description:
      "A bundle of dry, leafless twigs. Plants as a dead bush you can walk straight through, for that parched look.",
    icon_path: "/items/dead_bush.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "DEAD_BUSH" },
  },
  pine_log: {
    item_type_id: "pine_log",
    display_name: "Pine Log",
    description:
      "A resinous pine log from the taiga: dark flaky bark around pale wood.",
    icon_path: "/items/pine_log.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "PINE_LOG" },
  },
  acacia_log: {
    item_type_id: "acacia_log",
    display_name: "Acacia Log",
    description:
      "A grey-barked acacia log from the savanna, orange heartwood at the ends.",
    icon_path: "/items/acacia_log.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "ACACIA_LOG" },
  },
  jungle_log: {
    item_type_id: "jungle_log",
    display_name: "Jungle Log",
    description:
      "A moss-flecked log from a jungle giant, tight growth rings at the ends.",
    icon_path: "/items/jungle_log.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "JUNGLE_LOG" },
  },
  cherry_log: {
    item_type_id: "cherry_log",
    display_name: "Cherry Log",
    description:
      "A glossy dark cherry log from the blossom groves, rosy wood at the ends.",
    icon_path: "/items/cherry_log.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "CHERRY_LOG" },
  },
  dead_log: {
    item_type_id: "dead_log",
    display_name: "Dead Log",
    description:
      "A grey, weather-bleached log from a dead forest. Builds a wall with a haunted look.",
    icon_path: "/items/dead_log.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "DEAD_LOG" },
  },
  pine_leaves: {
    item_type_id: "pine_leaves",
    display_name: "Pine Needles",
    description:
      "A dark-green bough of pine needles. Places as a canopy block you can walk through.",
    icon_path: "/items/pine_leaves.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "PINE_LEAVES" },
  },
  acacia_leaves: {
    item_type_id: "acacia_leaves",
    display_name: "Acacia Leaves",
    description:
      "A spread of small olive acacia leaves. Places as a canopy block you can walk through.",
    icon_path: "/items/acacia_leaves.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "ACACIA_LEAVES" },
  },
  jungle_leaves: {
    item_type_id: "jungle_leaves",
    display_name: "Jungle Leaves",
    description:
      "A lush clump of broad jungle leaves. Places as a canopy block you can walk through.",
    icon_path: "/items/jungle_leaves.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "JUNGLE_LEAVES" },
  },
  cherry_leaves: {
    item_type_id: "cherry_leaves",
    display_name: "Cherry Blossoms",
    description:
      "A cloud of pink cherry blossom. Places as a canopy block you can walk through — spring, wherever you want it.",
    icon_path: "/items/cherry_leaves.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "CHERRY_LEAVES" },
  },
  campfire: {
    item_type_id: "campfire",
    display_name: "Campfire",
    description:
      "Crossed logs and a ring of stones, ready to light. Places as a burning campfire you can walk through — it warms and lights the night but does no harm, and sand is blown into glass flasks over it.",
    icon_path: "/items/campfire.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "CAMPFIRE" },
  },
  wizard_totem: {
    item_type_id: "wizard_totem",
    display_name: "Wizard Totem",
    description:
      "A block of dark stone carved with glowing runes, pried from a wizard's totem pole. Places as a solid block; stack a few for a totem of your own.",
    icon_path: "/items/wizard_totem.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "WIZARD_TOTEM" },
  },
  birch_log: {
    item_type_id: "birch_log",
    display_name: "Birch Log",
    description:
      "A slender birch log: white bark scored with black around pale cream wood.",
    icon_path: "/items/birch_log.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "BIRCH_LOG" },
  },
  birch_leaves: {
    item_type_id: "birch_leaves",
    display_name: "Birch Leaves",
    description:
      "A bright spray of yellow-green birch leaves. Places as a canopy block you can walk through.",
    icon_path: "/items/birch_leaves.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "BIRCH_LEAVES" },
  },
  mossy_stone_block: {
    item_type_id: "mossy_stone_block",
    display_name: "Mossy Stone",
    description:
      "Moss-furred stone broken from a woodland boulder. Builds walls that look a century old on the day they go up.",
    icon_path: "/items/mossy_stone_block.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "MOSSY_STONE" },
  },
  sandstone_block: {
    item_type_id: "sandstone_block",
    display_name: "Sandstone",
    description:
      "A block of warm, banded sandstone chipped from a desert boulder. Softer than stone and quicker to quarry.",
    icon_path: "/items/sandstone_block.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type: "SANDSTONE" },
  },
  // The fern and the mushroom live in undergrowth-item-types.ts.
  ...UNDERGROWTH_ITEM_TYPES,
  // The maple and aspen logs and leaves and pumpkins in autumn-item-types.ts.
  ...AUTUMN_ITEM_TYPES,
  ...CLOTHING_ITEM_TYPES,
  // The bows and their arrows live in archery-item-types.ts.
  ...ARCHERY_ITEM_TYPES,
  // The sword and the battleaxe live in weapon-item-types.ts.
  ...WEAPON_ITEM_TYPES,
  // The hoe, seeds, wheat, honey and the bee hive live in farming-item-types.ts.
  ...FARMING_ITEM_TYPES,
  ...MASONRY_ITEM_TYPES,
  // Each dungeon's walls and the Demon King's Castle's furnishings live in
  // dungeon-item-types.ts.
  ...DUNGEON_ITEM_TYPES,
  // The wands live in wand-item-types.ts, the grimoires in
  // grimoire-item-types.ts.
  ...WAND_ITEM_TYPES,
  ...GRIMOIRE_ITEM_TYPES,
  // The bird's nest lives in bird-item-types.ts.
  ...BIRD_ITEM_TYPES,
  // The torch lives in light-item-types.ts.
  ...LIGHT_ITEM_TYPES,
  // The workbench, the alchemy table and the glass flask live in
  // crafting-item-types.ts, the potions in potion-item-types.ts.
  ...CRAFTING_ITEM_TYPES,
  ...POTION_ITEM_TYPES,
  // The cottage blocks live in cottage-item-types.ts, the campfire's home
  // cooking in cooking-item-types.ts.
  ...COTTAGE_ITEM_TYPES,
  ...COOKING_ITEM_TYPES,
  // The village blocks live in village-item-types.ts, the fountain in
  // fountain-item-types.ts, the cottagecore decorations in
  // cottage-decor-item-types.ts.
  ...VILLAGE_ITEM_TYPES,
  ...FOUNTAIN_ITEM_TYPES,
  ...COTTAGE_DECOR_ITEM_TYPES,
  // The castle blocks live in fortress-item-types.ts.
  ...FORTRESS_ITEM_TYPES,
  // Wool, the shears and the bed live in wool-item-types.ts, the dyes in
  // dye-item-types.ts.
  ...WOOL_ITEM_TYPES,
  ...DYE_ITEM_TYPES,
  // The fishing rod, the fish and grilled fish live in fishing-item-types.ts.
  ...FISHING_ITEM_TYPES,
  // The hedge, the crate and the woodpile live in yard-item-types.ts.
  ...YARD_ITEM_TYPES,
  berries: {
    item_type_id: "berries",
    display_name: "Berries",
    description:
      "A handful of ripe berries picked from a bush. Eat them to slowly mend your wounds over the next few seconds.",
    icon_path: "/items/berries.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: {
      kind: "consume",
      heal_amount: BERRIES_HEAL_AMOUNT,
      heal_duration_seconds: BERRIES_HEAL_DURATION_SECONDS,
    },
  },
  meat: {
    item_type_id: "meat",
    display_name: "Meat",
    description:
      "A cut of wild game, hunted from the animals that graze by day — deer, rabbits, turkeys, sheep, mountain goats, penguins and camels — or, for the brave, a bear. Eat it to mend your wounds — more than berries do, and more slowly.",
    icon_path: "/items/meat.png",
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: {
      kind: "consume",
      heal_amount: MEAT_HEAL_AMOUNT,
      heal_duration_seconds: MEAT_HEAL_DURATION_SECONDS,
    },
  },
};

export function getItemTypeDefinition(
  item_type_id: ItemTypeId,
): ItemTypeDefinition {
  const definition: ItemTypeDefinition | undefined = ITEM_TYPES[item_type_id];
  if (!definition) {
    throw new Error(`Unknown item type: ${item_type_id}`);
  }
  return definition;
}

export function listItemTypeDefinitions(): ItemTypeDefinition[] {
  return itemTypeIds.map((item_type_id) =>
    getItemTypeDefinition(item_type_id),
  );
}
