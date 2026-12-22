/**
 * Every kind of item that can exist in an inventory: the humble tree stick
 * (a melee weapon), the stone axe (a melee weapon that is also the tool
 * for felling wood), the fire, water, wind and earth staves (casting
 * fireballs, waterballs, wind gusts and rock blasts respectively), the
 * healing staff (a healing orb on left click, a self-mend on right click),
 * and the buildable
 * voxel blocks (each places its block type onto the world's block grid —
 * including the portal block, which opens a gateway to another world, and
 * the ground decorations: grass tufts, the flowers — wildflowers, roses,
 * tulips, sunflowers, daisies and bluebells — loose stones, and plain or
 * berry-laden bushes), plus the food: berries gathered from berry bushes,
 * eaten to slowly mend wounds — and the blocks of the colder and hotter
 * climates: snow, ice and gravel, the desert cactus and the dead bush, and
 * the logs and leaves of the pine, acacia, jungle and cherry trees, and the
 * grey dead log of the dead forests — and the structure blocks, the
 * campfire and the wizard totem, that the world's goblin camps and wizard
 * totems are built from — and the birch's log and leaves, the mossy stone
 * and sandstone the boulders are made of, and the archery kit (grouped in
 * `archery-item-types.ts`): the hunting bow and the longbow, and the arrows
 * they loose — and the woodland undergrowth:
 * ferns and mushrooms (grouped in `undergrowth-item-types.ts`) — and the
 * clothes (grouped in `clothing-item-types.ts`): the cloth shirt, pants
 * and shoes every character starts in, dyed their default colours, the
 * leather tunic, and the straw and wizard's hats — and the sword
 * (grouped in `weapon-item-types.ts`) — and meat, the food the world's
 * animals (deer, rabbits, turkeys, sheep, mountain goats, penguins, camels,
 * bears) drop when hunted — and the second bed of
 * flowers (grouped with the first in `flower-item-types.ts`): poppies,
 * lavender, dandelions, cornflowers, orchids, lilies, edelweiss and
 * nightshade — and the autumn forests' maple and aspen logs and leaves
 * and pumpkins (grouped in `autumn-item-types.ts`) — and the farming kit
 * (grouped in `farming-item-types.ts`): the hoe that tills the ground,
 * wheat seeds and the wheat they grow, honey from a bee hive, and the hive
 * itself — and more legwear (grouped with the clothes): cloth shorts,
 * leather and flared trousers, and the pleated, cloth and long skirts —
 * and the dressed stone of the abandoned castles and the chest (grouped in
 * `masonry-item-types.ts`): stone bricks, cobblestone, stone stairs, the
 * stone battlement and the chest — and the dungeons' blocks (grouped in
 * `dungeon-item-types.ts`): each dungeon's walls and the Demon King's
 * Castle's furnishings — and the battleaxe (grouped with the sword in
 * `weapon-item-types.ts`) — and the wands (grouped in
 * `wand-item-types.ts`): the mage's, frost and enchanter's wands of the
 * arcane, frost and enchantment schools, and a quick-casting wand for each
 * of the elemental schools and life — and the grimoires (grouped in
 * `grimoire-item-types.ts`), the books advanced spells are learned from —
 * and the bird's nest taken down from a tree (grouped in
 * `bird-item-types.ts`) — and the crafting stations, the workbench and the
 * alchemy table, with the glass flask potions are brewed in (grouped in
 * `crafting-item-types.ts`), and the potions themselves (grouped in
 * `potion-item-types.ts`, one per entry of the potion registry,
 * `@/Potions`) — and the oak planks sawn from any log (grouped with the
 * dressed stone in `masonry-item-types.ts`) — and more to wear (grouped
 * with the clothes in `outfit-item-types.ts`): the knit cap, the cloth
 * tunic, the wizard's robe, leather boots, and the iron armour — helmet,
 * cuirass, greaves and boots — and the cottage blocks (grouped in
 * `cottage-item-types.ts`): cherry and birch planks, the hay bale, the
 * bookshelf, the woven rug, the flower pot and the lantern — and home
 * cooking from the campfire (grouped in `cooking-item-types.ts`): bread,
 * the berry tart, pumpkin pie and mushroom stew — and the village blocks
 * (grouped in `village-item-types.ts`): pine planks, oak and thatch stairs,
 * thatch, clay bricks, plaster, the timber frame, the glass window, the
 * barrel, and the oak table and chair — and the stone pickaxe, the tool for
 * quarrying stone — and two more dishes from the campfire: roast meat and
 * honey cake — and the water fountain (in `fountain-item-types.ts`) — and
 * the cottagecore decorations (in `cottage-decor-item-types.ts`): the
 * pantry shelf, the crockery dresser, the patchwork quilt, the picnic
 * blanket, candles, the picnic basket, the tea table, the rose trellis and
 * the white picket fence — and the castle blocks (in
 * `fortress-item-types.ts`): mossy, cracked and chiseled stone bricks, the
 * arrow slit, the iron portcullis, the heraldic banner, the suit of armour,
 * the weapon rack, ivy and cobwebs — and the dresses, skirts and blouses
 * (grouped in `dress-item-types.ts`: tutus, ruffles, sundresses, tea and
 * party dresses, gowns and printed cloth) and the hair accessories (grouped
 * in `hair-accessory-item-types.ts`: a headband, bows, a ribbon, a flower
 * crown, a tiara and a princess crown) — and the yard blocks (in
 * `yard-item-types.ts`): the hedge, the crate and the woodpile.
 */
export const itemTypeIds = [
  "tree_stick",
  "stone_axe",
  "fire_staff",
  "water_staff",
  "wind_staff",
  "earth_staff",
  "healing_staff",
  "dirt_block",
  "sand_block",
  "stone_block",
  "wood_block",
  "leaves_block",
  "portal_block",
  "tall_grass",
  "flower",
  "rose",
  "tulip",
  "sunflower",
  "daisy",
  "bluebell",
  "stones",
  "bush",
  "berry_bush",
  "berries",
  "snow_block",
  "ice_block",
  "gravel_block",
  "cactus",
  "dead_bush",
  "pine_log",
  "acacia_log",
  "jungle_log",
  "cherry_log",
  "dead_log",
  "pine_leaves",
  "acacia_leaves",
  "jungle_leaves",
  "cherry_leaves",
  "campfire",
  "wizard_totem",
  "birch_log",
  "birch_leaves",
  "mossy_stone_block",
  "sandstone_block",
  "fern",
  "mushroom",
  "cloth_shirt",
  "cloth_pants",
  "cloth_shoes",
  "leather_tunic",
  "straw_hat",
  "wizard_hat",
  "hunting_bow",
  "longbow",
  "arrow",
  "iron_sword",
  "meat",
  "poppy",
  "lavender",
  "dandelion",
  "cornflower",
  "orchid",
  "lily",
  "edelweiss",
  "nightshade",
  "maple_log",
  "maple_leaves",
  "aspen_log",
  "aspen_leaves",
  "pumpkin",
  "hoe",
  "wheat_seeds",
  "wheat",
  "honey",
  "bee_hive",
  "cloth_shorts",
  "leather_trousers",
  "flared_trousers",
  "pleated_skirt",
  "cloth_skirt",
  "long_skirt",
  "stone_bricks",
  "cobblestone",
  "stone_stairs",
  "stone_battlement",
  "chest",
  "dungeon_wall",
  "barrow_stone",
  "webbed_rock",
  "forge_basalt",
  "demonstone",
  "demonstone_battlement",
  "demonstone_stairs",
  "drawbridge_planks",
  "drawbridge_railing",
  "royal_carpet",
  "demon_banner",
  "demon_throne",
  "iron_battleaxe",
  "mage_wand",
  "frost_wand",
  "enchanter_wand",
  "ember_wand",
  "tide_wand",
  "gale_wand",
  "stone_wand",
  "willow_wand",
  "grimoire_hellfire",
  "grimoire_maelstrom",
  "grimoire_waldgose",
  "grimoire_earthquake",
  "grimoire_sanctuary",
  "grimoire_sorganeil",
  "grimoire_catastravia",
  "grimoire_judradjim",
  "grimoire_blizzard",
  "grimoire_wayfarers_blessing",
  "bird_nest",
  "torch",
  "workbench",
  "alchemy_table",
  "glass_flask",
  "healing_potion",
  "greater_healing_potion",
  "mana_potion",
  "swiftness_potion",
  "featherfall_potion",
  "water_walking_potion",
  "water_breathing_potion",
  "stoneskin_potion",
  "might_potion",
  "clarity_potion",
  "shadows_potion",
  "glowing_potion",
  "warding_potion",
  "oak_planks",
  "oak_fence",
  "knit_cap",
  "cloth_tunic",
  "wizard_robe",
  "leather_boots",
  "iron_helmet",
  "iron_cuirass",
  "iron_greaves",
  "iron_boots",
  "cherry_planks",
  "birch_planks",
  "hay_bale",
  "bookshelf",
  "woven_rug",
  "flower_pot",
  "lantern",
  "bread",
  "berry_tart",
  "pumpkin_pie",
  "mushroom_stew",
  "pine_planks",
  "oak_stairs",
  "thatch",
  "thatch_stairs",
  "clay_bricks",
  "plaster",
  "timber_frame",
  "glass_window",
  "barrel",
  "oak_table",
  "oak_chair",
  "stone_pickaxe",
  "roast_meat",
  "honey_cake",
  "fountain",
  "pantry_shelf",
  "crockery_dresser",
  "patchwork_quilt",
  "picnic_blanket",
  "candles",
  "picnic_basket",
  "tea_table",
  "rose_trellis",
  "white_picket_fence",
  "mossy_stone_bricks",
  "cracked_stone_bricks",
  "chiseled_stone_bricks",
  "arrow_slit",
  "iron_portcullis",
  "heraldic_banner",
  "suit_of_armor",
  "weapon_rack",
  "ivy",
  "cobweb",
  "tutu",
  "ruffle_skirt",
  "polka_dot_skirt",
  "gingham_skirt",
  "heart_skirt",
  "sundress",
  "strawberry_sundress",
  "gingham_dress",
  "floral_tea_dress",
  "party_dress",
  "ball_gown",
  "starlight_gown",
  "puff_sleeve_blouse",
  "candy_stripe_top",
  "headband",
  "hair_bow",
  "polka_dot_bow",
  "hair_ribbon",
  "flower_crown",
  "tiara",
  "princess_crown",
  // The shepherd's kit and what wool makes (see wool-item-types.ts): wool
  // sheared from sheep, the shears, and the bed
  "wool",
  "shears",
  "bed",
  // The dyes (see dye-item-types.ts and @/Dyes)
  "red_dye",
  "orange_dye",
  "yellow_dye",
  "green_dye",
  "blue_dye",
  "purple_dye",
  "pink_dye",
  "white_dye",
  "brown_dye",
  "black_dye",
  // The angler's kit and catch (see fishing-item-types.ts and @/Fishing)
  "fishing_rod",
  "perch",
  "trout",
  "bass",
  "salmon",
  "pufferfish",
  "moonfish",
  "golden_carp",
  "grilled_fish",
  // The yard blocks (see yard-item-types.ts)
  "hedge",
  "crate",
  "woodpile",
] as const satisfies readonly string[];

export type ItemTypeId = (typeof itemTypeIds)[number];

export function isItemTypeId(value: unknown): value is ItemTypeId {
  return (
    typeof value === "string" && (itemTypeIds as readonly string[]).includes(value)
  );
}
