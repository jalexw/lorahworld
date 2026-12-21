import { AUTUMN_BLOCK_TYPE_DEFINITIONS } from "./autumn-block-types";
import { FLOWER_BLOCK_TYPE_DEFINITIONS } from "./flower-block-types";
import { LEAF_BLOCK_TYPE_DEFINITIONS } from "./leaf-block-types";
import { UNDERGROWTH_BLOCK_TYPE_DEFINITIONS } from "./undergrowth-block-types";
import { FARM_BLOCK_TYPE_DEFINITIONS } from "./farm-block-types";
import { DUNGEON_BLOCK_TYPE_DEFINITIONS } from "./dungeon-block-types";
import { MASONRY_BLOCK_TYPE_DEFINITIONS } from "./masonry-block-types";
import { CHEST_BLOCK_TYPE_DEFINITIONS } from "./chest-block-types";
import { BIRD_NEST_BLOCK_TYPE_DEFINITIONS } from "./bird-nest-block-types";
import { CRAFTING_STATION_BLOCK_TYPE_DEFINITIONS } from "./crafting-station-block-types";
import { FENCE_BLOCK_TYPE_DEFINITIONS } from "./fence-block-types";
import { STILL_WATER_BLOCK_TYPE_DEFINITIONS } from "./still-water-block-types";
import { COTTAGE_BLOCK_TYPE_DEFINITIONS } from "./cottage-block-types";
import { VILLAGE_BLOCK_TYPE_DEFINITIONS } from "./village-block-types";
import { FOUNTAIN_BLOCK_TYPE_DEFINITIONS } from "./fountain-block-types";
import { COTTAGE_DECOR_BLOCK_TYPE_DEFINITIONS } from "./cottage-decor-block-types";
import { FORTRESS_BLOCK_TYPE_DEFINITIONS } from "./fortress-block-types";
import { YARD_BLOCK_TYPE_DEFINITIONS } from "./yard-block-types";
import { BED_BLOCK_TYPE_DEFINITIONS } from "./bed-block-types";

/**
 * Every kind of voxel block that can exist in the world — either generated
 * with the terrain (tree trunks, canopies) or placed by players on the block
 * grid. Block types are data, like item types and spells: adding one is a
 * registry entry here (plus a colour/texture entry in the client's block
 * appearance modules), not a new code path. The flowers are grouped in
 * `flower-block-types.ts`, the leaves in `leaf-block-types.ts`, the
 * ferns and mushrooms in `undergrowth-block-types.ts`, the autumn forests'
 * logs and pumpkins in `autumn-block-types.ts` and the farming blocks (the
 * bee hive, tilled soil, wheat) in `farm-block-types.ts`, and the dungeon
 * blocks (the walls, the rift stone and the rift) in `dungeon-block-types.ts`
 * — the Demon King's Castle's furnishings among them, in
 * `castle-block-types.ts` —, the dressed stone of the overworld's abandoned
 * castles (stone bricks, cobblestone, stairs, battlements) in
 * `masonry-block-types.ts`, the chest in `chest-block-types.ts`, the
 * bird's nest in `bird-nest-block-types.ts`, the crafting stations (the
 * workbench, the alchemy table) in `crafting-station-block-types.ts`, the
 * fence in `fence-block-types.ts`, still water in
 * `still-water-block-types.ts` and the cottage blocks (the cherry and
 * birch planks, the hay bale, the bookshelf, the woven rug, the flower pot
 * and the lantern) in `cottage-block-types.ts`, and the village blocks
 * (pine planks, oak and thatch stairs, thatch, clay bricks, plaster, the
 * timber frame, the glass window, the barrel, the oak table and chair) in
 * `village-block-types.ts`, the water fountain in
 * `fountain-block-types.ts`, and the cottagecore decorations (the pantry
 * shelf, the crockery dresser, the patchwork quilt, the picnic blanket,
 * candles, the picnic basket, the tea table and the rose trellis) in
 * `cottage-decor-block-types.ts` — the white picket fence with the oak one
 * in `fence-block-types.ts` —, and what gives an old castle its character
 * (mossy, cracked and chiseled stone bricks, the arrow slit, the iron
 * portcullis, the heraldic banner, the suit of armour, the weapon rack, ivy
 * and cobwebs) in `fortress-block-types.ts`, and what fills a village's
 * yards (the hedge, the crate and the woodpile) in `yard-block-types.ts`.
 */
export const BLOCK_TYPES = [
  // The temperate set (the flowers are grouped in flower-block-types.ts)...
  "DIRT",
  "SAND",
  "STONE",
  "WOOD_LOG",
  "LEAVES",
  "PORTAL",
  "TALL_GRASS",
  "FLOWER",
  "STONES",
  "BUSH",
  "BERRY_BUSH",
  "ROSE",
  "TULIP",
  "SUNFLOWER",
  "DAISY",
  "BLUEBELL",
  // ...and the blocks of the cold and hot climates.
  "SNOW",
  "ICE",
  "GRAVEL",
  "CACTUS",
  "DEAD_BUSH",
  // The logs of the climate trees (WOOD_LOG above is the oak's).
  "PINE_LOG",
  "ACACIA_LOG",
  "JUNGLE_LOG",
  "CHERRY_LOG",
  "DEAD_LOG",
  // ...and their canopies (LEAVES above is the oak's; see leaf-block-types.ts).
  "PINE_LEAVES",
  "ACACIA_LEAVES",
  "JUNGLE_LEAVES",
  "CHERRY_LEAVES",
  // The structure blocks: what the goblin camps and wizard totems are built
  // of (see @/Structures), also placeable by players.
  "CAMPFIRE",
  "WIZARD_TOTEM",
  // The birch: a pale-barked tree of the forests, plains and taiga...
  "BIRCH_LOG",
  "BIRCH_LEAVES",
  // ...the rock the boulders are made of (plain STONE above; mossy in the
  // damp woods, sandstone in the hot, dry lands)...
  "MOSSY_STONE",
  "SANDSTONE",
  // ...and the undergrowth of the woods (see undergrowth-block-types.ts).
  "FERN",
  "MUSHROOM",
  // The second bed of flowers (see flower-block-types.ts): meadow poppies,
  // lavender, dandelions and cornflowers, jungle orchids, lilies, the
  // edelweiss of the cold heights and the dead forest's nightshade.
  "POPPY",
  "LAVENDER",
  "DANDELION",
  "CORNFLOWER",
  "ORCHID",
  "LILY",
  "EDELWEISS",
  "NIGHTSHADE",
  // The autumn forests (see autumn-block-types.ts): the maple and aspen
  // logs, their scarlet and golden canopies (with the other leaves in
  // leaf-block-types.ts), and the pumpkins on the forest floor.
  "MAPLE_LOG",
  "MAPLE_LEAVES",
  "ASPEN_LOG",
  "ASPEN_LEAVES",
  "PUMPKIN",
  // The farming blocks (see farm-block-types.ts and @/Farming): the bee
  // hive that fills with honey, tilled soil and the wheat sown on it.
  "BEE_HIVE",
  "TILLED_SOIL",
  "WHEAT",
  // The dungeon blocks (see dungeon-block-types.ts and @/Dungeons): the
  // walls of the dungeon worlds (each dungeon builds with its own), and
  // the rift stone and rift of the portals that lead into them (and out
  // again).
  "DUNGEON_WALL",
  "BARROW_WALL",
  "WEBBED_WALL",
  "FORGE_WALL",
  "DUNGEON_GATE",
  "DUNGEON_PORTAL",
  // The Demon King's Castle (see dungeon-block-types.ts and
  // castle-block-types.ts): its demonstone walls, and the drawbridge,
  // carpet, banners and throne it is furnished with.
  "CASTLE_WALL",
  "DRAWBRIDGE",
  "ROYAL_CARPET",
  "DEMON_BANNER",
  "DEMON_THRONE",
  // Dressed stone (see masonry-block-types.ts): what the overworld's
  // abandoned castles are built of (see @/Structures), and anyone's to
  // build with...
  "STONE_BRICKS",
  "COBBLESTONE",
  "STONE_STAIRS",
  "STONE_BATTLEMENT",
  // ...and the chest that holds items (see chest-block-types.ts).
  "CHEST",
  // Turf: earth with grass growing on top — an abandoned castle's courtyard.
  "GRASS_BLOCK",
  // The Demon King's ramparts: demonstone battlements and stairs (see
  // castle-block-types.ts).
  "CASTLE_BATTLEMENT",
  "CASTLE_STAIRS",
  // ...and the railing along its drawbridge.
  "DRAWBRIDGE_RAILING",
  // The bird's nest in the trees' crowns (see bird-nest-block-types.ts).
  "BIRD_NEST",
  // The crafting stations (see crafting-station-block-types.ts and
  // @/Crafting): the workbench and the alchemy table.
  "WORKBENCH",
  "ALCHEMY_TABLE",
  // Sawn oak boards: what a house's walls and floors are built of (the
  // map editor's cottage among them — see @/Prefabs).
  "OAK_PLANKS",
  // The fence whose rails join the fences beside it (see
  // fence-block-types.ts), and the still water of wells and troughs (see
  // still-water-block-types.ts) — the map editor's farms and villages.
  "OAK_FENCE",
  "STILL_WATER",
  // The cottage blocks (see cottage-block-types.ts): soft-coloured planks,
  // a hay bale, and the furnishings that make a house a home — a bookshelf,
  // a woven rug, a flower pot and a lantern.
  "CHERRY_PLANKS",
  "BIRCH_PLANKS",
  "HAY_BALE",
  "BOOKSHELF",
  "WOVEN_RUG",
  "FLOWER_POT",
  "LANTERN",
  // The village blocks (see village-block-types.ts): pine planks, oak and
  // thatch stairs, thatch, clay bricks, plaster and the timber frame, the
  // glass window, the barrel, and the oak table and chair.
  "PINE_PLANKS",
  "OAK_STAIRS",
  "THATCH",
  "THATCH_STAIRS",
  "CLAY_BRICKS",
  "PLASTER",
  "TIMBER_FRAME",
  "GLASS_WINDOW",
  "BARREL",
  "OAK_TABLE",
  "OAK_CHAIR",
  // The water fountain (see fountain-block-types.ts): a stone basin, a
  // pedestal and a spout playing a jet of water.
  "FOUNTAIN",
  // The cottagecore decorations (see cottage-decor-block-types.ts): a
  // pantry shelf and a crockery dresser, a patchwork quilt and a picnic
  // blanket, candles, a picnic basket, a tea table and a rose trellis...
  "PANTRY_SHELF",
  "CROCKERY_DRESSER",
  "PATCHWORK_QUILT",
  "PICNIC_BLANKET",
  "CANDLES",
  "PICNIC_BASKET",
  "TEA_TABLE",
  "ROSE_TRELLIS",
  // ...and the white picket fence round the garden (see fence-block-types.ts).
  "WHITE_PICKET_FENCE",
  // What gives an old castle its character (see fortress-block-types.ts):
  // weathered and worked masonry, the portcullis, the hall's banners,
  // armour and weapons, and the ivy and cobwebs of a ruin
  "MOSSY_STONE_BRICKS",
  "CRACKED_STONE_BRICKS",
  "CHISELED_STONE_BRICKS",
  "ARROW_SLIT",
  "IRON_PORTCULLIS",
  "HERALDIC_BANNER",
  "SUIT_OF_ARMOR",
  "WEAPON_RACK",
  "IVY",
  "COBWEB",
  // The bed that sets a player's spawn point (see bed-block-types.ts)
  "BED",
  // The yard blocks (see yard-block-types.ts): the clipped hedge, the
  // packing crate and the stack of firewood
  "HEDGE",
  "CRATE",
  "WOODPILE",
] as const satisfies readonly string[];

export type BlockType = (typeof BLOCK_TYPES)[number];

export function isValidBlockType(value: unknown): value is BlockType {
  return (
    typeof value === "string" &&
    (BLOCK_TYPES as readonly string[]).includes(value)
  );
}

/**
 * How a block fills its lattice cell. Every block occupies exactly one cell
 * for the purposes of the block grid (placement, breaking, persistence), but
 * not every block *looks* like a cube:
 *
 * - `cube`: a full unit cube filling the cell.
 * - `cross`: two crossed vertical sprite planes rising from the cell floor —
 *   the Minecraft-style plant shape used for grass tufts and flowers.
 * - `rock_pile`: a few small stones scattered on the cell floor.
 * - `bush`: a rounded, leafy shrub of a few foliage lumps standing on the
 *   cell floor.
 * - `berry_bush`: the same shrub, studded with ripe berries.
 * - `campfire`: a ring of stones around crossed logs with flames licking up
 *   from them, standing on the cell floor — the heart of a goblin camp.
 * - `pumpkin`: a squat, ribbed pumpkin with a curling stem, sitting on the
 *   cell floor.
 * - `tilled_soil`: a thin layer of furrowed earth lying on the cell floor —
 *   ground a hoe has turned over.
 * - `crop`: the same furrowed layer with a crop's stalks rising from it in
 *   a hash of sprite planes; the stalks' look follows the crop's growth
 *   stage.
 * - `carpet`: a thin square of cloth lying flat on the cell floor.
 * - `banner`: an iron standard with a cloth banner hanging from its
 *   crossbar, standing on the cell floor and facing south (+z).
 * - `throne`: a high-backed, horned throne on the cell floor, facing south
 *   (+z) — the castle's throne room runs from its doors in the south up to
 *   it.
 * - `stairs`: a stair — a half-height tread across the cell's front and a
 *   full-height step behind it, the tread on the side the block faces.
 * - `battlement`: a course of masonry crowned with a merlon at each corner,
 *   so a row of them along a wall top reads as crenellations.
 * - `chest`: a lidded chest a little smaller than its cell, its latch on
 *   the side the block faces.
 * - `railing`: a post in the middle of the cell with two rails through it,
 *   running across the side the block faces, so a row of them is a railing
 *   along the edge of a bridge.
 * - `nest`: a shallow bowl of woven twigs sitting on the cell floor — a
 *   bird's nest, perched on the bough beneath it.
 * - `fence`: a post in the middle of the cell; its rails run on to the
 *   fence (or the wall) beside it on each side (`fence-joins.ts`), so a
 *   line of them is one fence, corners and all.
 * - `flower_pot`: a little terracotta pot of soil with a bloom in it,
 *   sitting on the cell floor.
 * - `lantern`: a small iron-framed lantern with a glowing glass core and a
 *   ring handle on its roof, standing on the cell floor.
 * - `window`: an oak frame round four panes of glass, upright across the
 *   middle of the cell, its glass facing the way the block faces — a
 *   window glazing a wall's opening.
 * - `table`: an oak top on four legs, standing on the cell floor.
 * - `chair`: a ladder-backed chair on the cell floor, its seat facing the
 *   way the block faces and its back on the other side.
 * - `fountain`: a round stone basin of water filling its cell's floor, a
 *   pedestal rising from the middle to a little bowl, and a spout on top
 *   playing a jet of water.
 * - `candles`: three candles of different heights on a little dish on the
 *   cell floor, their flames glowing.
 * - `basket`: a lidded wicker hamper on the cell floor.
 * - `tea_table`: a little round table under a cloth, set with a teapot and
 *   cups, on the cell floor.
 * - `trellis`: a lattice upright across the middle of the cell with a
 *   climbing rose on it, its blooms on the side the block faces.
 * - `picket_fence`: a white pointed picket in the middle of the cell; its
 *   rails and pickets run on to the fence (or the wall) beside it like the
 *   oak fence's.
 * - `portcullis`: a grating of iron bars upright across the middle of the
 *   cell, spiked at its foot, running across the side the block faces.
 * - `wall_banner`: a banner hung from an iron rod flat against the back of
 *   the cell, its face on the side the block faces — hung on the wall behind.
 * - `armor_stand`: a suit of armour on a wooden stand, standing on the cell
 *   floor and facing the way the block faces.
 * - `weapon_rack`: an oak rack of weapons on the cell floor against the
 *   back of the cell, facing the way the block faces.
 * - `ivy`: climbing leaves lying flat against the back of the cell — on the
 *   wall behind — their face on the side the block faces.
 * - `bed`: an oak bed on the cell floor, its headboard at the back of the
 *   cell and its foot on the side the block faces.
 *
 * The client's block renderer picks its geometry from the shape. Whether a
 * block collides at all comes from `solid`; a solid block collides as the
 * part of its cell its shape fills (`block-collision-shapes.ts`) — all of it
 * for nearly every shape, a stair's tread and step for a stair, so a flight
 * of them is walked up. The decorations' shapes are all non-solid — a plant
 * you walk through, never a ledge you stand on — and only the
 * `SOLID_BLOCK_SHAPES` (the cube and the stone and wood shapes that fill
 * most of their cell) may be solid.
 */
export const BLOCK_SHAPES = [
  "cube",
  "cross",
  "rock_pile",
  "bush",
  "berry_bush",
  "campfire",
  "pumpkin",
  "tilled_soil",
  "crop",
  "carpet",
  "banner",
  "throne",
  "stairs",
  "battlement",
  "chest",
  "railing",
  "nest",
  "fence",
  "flower_pot",
  "lantern",
  "window",
  "table",
  "chair",
  "fountain",
  "candles",
  "basket",
  "tea_table",
  "trellis",
  "picket_fence",
  "portcullis",
  "wall_banner",
  "armor_stand",
  "weapon_rack",
  "ivy",
  "bed",
] as const satisfies readonly string[];

export type BlockShape = (typeof BLOCK_SHAPES)[number];

/**
 * The shapes a solid block may have: the cube, the masonry, the chest, the
 * railing, the fences (oak and picket), the window, the fountain and the
 * portcullis. The battlement, the chest, the railing, the fences, the
 * window, the fountain and the portcullis collide as their whole cell (a
 * railing or a fence stops a body at its cell's edge, a block high — no
 * monster steps over it; nobody climbs in through a window, wades through
 * a fountain or squeezes between a portcullis's bars); the stair collides
 * as its tread and step.
 * Every other shape is a decoration and never solid.
 */
export const SOLID_BLOCK_SHAPES = [
  "cube",
  "stairs",
  "battlement",
  "chest",
  "railing",
  "fence",
  "window",
  "fountain",
  "picket_fence",
  "portcullis",
] as const satisfies readonly BlockShape[];

export type SolidBlockShape = (typeof SOLID_BLOCK_SHAPES)[number];

export function isSolidBlockShape(shape: BlockShape): shape is SolidBlockShape {
  return (SOLID_BLOCK_SHAPES as readonly BlockShape[]).includes(shape);
}

/**
 * What a block is made of, for the purposes of *breaking* it: a tool that
 * lists a material in its `mining_speed` breaks blocks of that material
 * faster than a bare hand (an axe on wood, say). Every block belongs to
 * exactly one material; the hand works on all of them at the base rate.
 */
export const BLOCK_MATERIALS = [
  "earth",
  "stone",
  "wood",
  "foliage",
] as const satisfies readonly string[];

export type BlockMaterial = (typeof BLOCK_MATERIALS)[number];

export function isValidBlockMaterial(value: unknown): value is BlockMaterial {
  return (
    typeof value === "string" &&
    (BLOCK_MATERIALS as readonly string[]).includes(value)
  );
}

export interface IBlockTypeDefinition {
  readonly block_type: BlockType;
  readonly display_name: string;
  readonly description: string;
  /** How the block fills its cell visually (see {@link BlockShape}). */
  readonly shape: BlockShape;
  /**
   * Solid blocks contribute their column top to the shared ground height
   * sampler: players (and mobs) stand on them and collide with their sides.
   * Non-solid blocks (leaves) are decoration — bodies pass straight through,
   * which is what lets players walk beneath tree canopies in a physics
   * engine that treats the world as a heightfield.
   */
  readonly solid: boolean;
  /** What the block is made of; which tools speed up breaking it. */
  readonly material: BlockMaterial;
  /**
   * Seconds of continuous mining a bare hand needs to break the block; the
   * server ticks the breaking progress and only removes the block once the
   * time is up (see `Inventory/block-breaking.ts` for how a tool shortens
   * it). `0` breaks instantly — the decorations you brush aside rather than
   * dig out.
   */
  readonly hardness: number;
  /**
   * How much larger (or smaller) than its shape's authored geometry the
   * block is drawn, as a uniform multiplier; omitted means `1`. Purely
   * presentation, like `shape`: the client scales each instance about its
   * anchor (the cell floor for the standing shapes) so a shrub authored to
   * fit its cell can be shown at a more imposing size. Collision, placement,
   * breaking and persistence stay on the one-cell block grid regardless —
   * meant for the non-solid decorations, whose foliage may spill a little
   * into neighbouring cells without anyone bumping into it.
   */
  readonly display_scale?: number;
  /**
   * For a block that grows or fills over time (a crop, a bee hive): how
   * many stages it passes through. Each such block carries its current
   * stage, `0` to `growth_stages - 1`, on its definition in the world
   * (`WorldBlockDefinition.growth_stage`); how it advances is the farming
   * registry's (`@/Farming`). Omitted for every block that never changes.
   */
  readonly growth_stages?: number;
  /**
   * Set for a block no player can break, whatever they hold and whatever
   * the world allows — the bedrock of the block registry: the server
   * refuses to start breaking it and the client never starts the cracks.
   * The rifts and their rift stone are unbreakable (see
   * `dungeon-block-types.ts`); `hardness` is then only what the wiki would
   * quote were it ever breakable. Omitted for every ordinary block — a
   * dungeon's walls included, which stand because the dungeon's world
   * disallows building (the `building` world setting), not because of
   * what they are.
   */
  readonly unbreakable?: true;
  /**
   * Set for a block that looks different from each side (a stair, a
   * chest): every block of the type carries a `facing` on its definition in
   * the world (`WorldBlockDefinition.facing`, see `block-facing.ts`) — the
   * side its front is on, turned towards whoever placed it. Omitted for
   * every block that looks the same all round.
   */
  readonly orientable?: true;
  /**
   * For a block that holds items (a chest): how many slots it has. Every
   * block of the type carries its `contents` — that many slots, empty ones
   * null — on its definition in the world (see `chest-block-types.ts`).
   * Omitted for every block that holds nothing.
   */
  readonly container_capacity?: number;
}

/** The uniform multiplier a block type is drawn at (see `display_scale`). */
export const DEFAULT_BLOCK_DISPLAY_SCALE = 1 as const satisfies number;

/**
 * The bushes are authored to fit their cell (about half a block tall) and
 * read as scrub at that size; drawn this much larger they stand nearly a
 * block tall, a proper shrub you notice from across the meadow.
 */
export const BUSH_DISPLAY_SCALE = 1.6 as const satisfies number;

export const BLOCK_TYPE_DEFINITIONS: Record<BlockType, IBlockTypeDefinition> = {
  // The flowers (FLOWER, ROSE, TULIP, ...) live in flower-block-types.ts,
  // the leaves (LEAVES, PINE_LEAVES, ...) in leaf-block-types.ts and the
  // undergrowth (FERN, MUSHROOM) in undergrowth-block-types.ts, and the
  // autumn forests' MAPLE_LOG, ASPEN_LOG and PUMPKIN in autumn-block-types.ts.
  ...FLOWER_BLOCK_TYPE_DEFINITIONS,
  ...LEAF_BLOCK_TYPE_DEFINITIONS,
  ...UNDERGROWTH_BLOCK_TYPE_DEFINITIONS,
  ...AUTUMN_BLOCK_TYPE_DEFINITIONS,
  // The farming blocks (BEE_HIVE, TILLED_SOIL, WHEAT) in farm-block-types.ts.
  ...FARM_BLOCK_TYPE_DEFINITIONS,
  // The dungeon blocks (the dungeon walls, DUNGEON_GATE, DUNGEON_PORTAL)
  // in dungeon-block-types.ts.
  ...DUNGEON_BLOCK_TYPE_DEFINITIONS,
  // The dressed stone (STONE_BRICKS, COBBLESTONE, STONE_STAIRS,
  // STONE_BATTLEMENT) in masonry-block-types.ts, the CHEST in
  // chest-block-types.ts.
  ...MASONRY_BLOCK_TYPE_DEFINITIONS,
  ...CHEST_BLOCK_TYPE_DEFINITIONS,
  // The BIRD_NEST in bird-nest-block-types.ts.
  ...BIRD_NEST_BLOCK_TYPE_DEFINITIONS,
  // The WORKBENCH and the ALCHEMY_TABLE in crafting-station-block-types.ts.
  ...CRAFTING_STATION_BLOCK_TYPE_DEFINITIONS,
  // The OAK_FENCE in fence-block-types.ts, STILL_WATER in
  // still-water-block-types.ts.
  ...FENCE_BLOCK_TYPE_DEFINITIONS,
  ...STILL_WATER_BLOCK_TYPE_DEFINITIONS,
  // The cottage blocks (CHERRY_PLANKS, BIRCH_PLANKS, HAY_BALE, BOOKSHELF,
  // WOVEN_RUG, FLOWER_POT, LANTERN) in cottage-block-types.ts.
  ...COTTAGE_BLOCK_TYPE_DEFINITIONS,
  // The village blocks (PINE_PLANKS, OAK_STAIRS, THATCH, THATCH_STAIRS,
  // CLAY_BRICKS, PLASTER, TIMBER_FRAME, GLASS_WINDOW, BARREL, OAK_TABLE,
  // OAK_CHAIR) in village-block-types.ts.
  ...VILLAGE_BLOCK_TYPE_DEFINITIONS,
  // The FOUNTAIN in fountain-block-types.ts.
  ...FOUNTAIN_BLOCK_TYPE_DEFINITIONS,
  // The cottagecore decorations in cottage-decor-block-types.ts (the
  // WHITE_PICKET_FENCE with the fences, above).
  ...COTTAGE_DECOR_BLOCK_TYPE_DEFINITIONS,
  ...FORTRESS_BLOCK_TYPE_DEFINITIONS,
  // The BED in bed-block-types.ts.
  ...BED_BLOCK_TYPE_DEFINITIONS,
  // The HEDGE, the CRATE and the WOODPILE in yard-block-types.ts.
  ...YARD_BLOCK_TYPE_DEFINITIONS,
  DIRT: {
    block_type: "DIRT",
    display_name: "Dirt Block",
    description: "A humble clod of earth. The bedrock of every great castle.",
    shape: "cube",
    solid: true,
    material: "earth",
    hardness: 0.75,
  },
  GRASS_BLOCK: {
    block_type: "GRASS_BLOCK",
    display_name: "Grass Block",
    description:
      "A sod of earth with grass growing on top, like the meadows themselves — what an abandoned castle's courtyard has grown over with. Dig it up and the grass comes away, leaving dirt.",
    shape: "cube",
    solid: true,
    material: "earth",
    hardness: 0.75,
  },
  SAND: {
    block_type: "SAND",
    display_name: "Sand Block",
    description: "Sun-bleached sand scooped from a beach or desert dune.",
    shape: "cube",
    solid: true,
    material: "earth",
    hardness: 0.5,
  },
  STONE: {
    block_type: "STONE",
    display_name: "Stone Block",
    description: "Quarried stone. Found beneath the dirt wherever cliffs show.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: 3,
  },
  WOOD_LOG: {
    block_type: "WOOD_LOG",
    display_name: "Wood Log",
    description:
      "A rough-hewn oak log, the same timber forest trees grow from — bark on the sides, growth rings at the ends.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: 3,
  },
  OAK_PLANKS: {
    block_type: "OAK_PLANKS",
    display_name: "Oak Planks",
    description:
      "Oak sawn into boards and pegged together — walls, floors and a roof over your head. Comes apart quicker than the log it was sawn from.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: 2,
  },
  // Deliberately non-solid: a portal teleports whoever *overlaps* its cell
  // (see GameState/simulation/detect-portal-contacts.ts), so bodies must be
  // able to step into it rather than being held out by the heightfield.
  PORTAL: {
    block_type: "PORTAL",
    display_name: "Portal Block",
    description:
      "A shimmering gateway attuned to another world. Step into it to travel there.",
    shape: "cube",
    solid: false,
    material: "stone",
    hardness: 1.5,
  },
  TALL_GRASS: {
    block_type: "TALL_GRASS",
    display_name: "Tall Grass",
    description:
      "A tuft of wild grass swaying on the plains. Walk straight through it.",
    shape: "cross",
    solid: false,
    material: "foliage",
    hardness: 0,
  },
  STONES: {
    block_type: "STONES",
    display_name: "Stones",
    description:
      "A scattering of loose stones. Small enough to step over without breaking stride.",
    shape: "rock_pile",
    solid: false,
    material: "stone",
    hardness: 0,
  },
  BUSH: {
    block_type: "BUSH",
    display_name: "Bush",
    description:
      "A leafy shrub rooted in the plains and forests. Nothing on it to eat — push straight through the foliage.",
    shape: "bush",
    solid: false,
    material: "foliage",
    hardness: 0,
    display_scale: BUSH_DISPLAY_SCALE,
  },
  BERRY_BUSH: {
    block_type: "BERRY_BUSH",
    display_name: "Berry Bush",
    description:
      "A shrub heavy with ripe berries. Break it to gather them — the first food a wanderer finds.",
    shape: "berry_bush",
    solid: false,
    material: "foliage",
    hardness: 0,
    display_scale: BUSH_DISPLAY_SCALE,
  },
  SNOW: {
    block_type: "SNOW",
    display_name: "Snow Block",
    description:
      "Packed snow from the tundra and the taiga. Cold, soft and quick to dig.",
    shape: "cube",
    solid: true,
    material: "earth",
    hardness: 0.4,
  },
  ICE: {
    block_type: "ICE",
    display_name: "Ice Block",
    description:
      "A block of clear blue ice hewn from a frozen sea. Hard as stone and twice as cold.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: 1.25,
  },
  GRAVEL: {
    block_type: "GRAVEL",
    display_name: "Gravel Block",
    description:
      "Loose grey shingle from a cold, stony shore. Crunches underfoot and shovels easily.",
    shape: "cube",
    solid: true,
    material: "earth",
    hardness: 0.6,
  },
  CACTUS: {
    block_type: "CACTUS",
    display_name: "Cactus",
    description:
      "A ribbed green cactus segment bristling with spines. Grows in columns in the hot deserts.",
    shape: "cube",
    solid: true,
    material: "foliage",
    hardness: 0.5,
  },
  PINE_LOG: {
    block_type: "PINE_LOG",
    display_name: "Pine Log",
    description:
      "A resinous log of dark, flaky bark from the taiga pines, pale wood showing at the cut ends.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: 3,
  },
  ACACIA_LOG: {
    block_type: "ACACIA_LOG",
    display_name: "Acacia Log",
    description:
      "A grey-barked log from a savanna acacia, its heartwood a warm orange where it was felled.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: 3,
  },
  JUNGLE_LOG: {
    block_type: "JUNGLE_LOG",
    display_name: "Jungle Log",
    description:
      "A moss-flecked log from a jungle giant, the growth rings packed tight at the ends.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: 3,
  },
  DEAD_LOG: {
    block_type: "DEAD_LOG",
    display_name: "Dead Log",
    description:
      "A leafless, grey, weather-bleached log from the dead forests. Dry and brittle — it splits easier than living wood.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: 2,
  },
  CHERRY_LOG: {
    block_type: "CHERRY_LOG",
    display_name: "Cherry Log",
    description:
      "A log of glossy, dark cherry bark from the blossom groves, rosy wood showing at the ends.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: 3,
  },
  BIRCH_LOG: {
    block_type: "BIRCH_LOG",
    display_name: "Birch Log",
    description:
      "A slender log of papery white bark scored with black, pale cream wood showing at the cut ends.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: 3,
  },
  MOSSY_STONE: {
    block_type: "MOSSY_STONE",
    display_name: "Mossy Stone",
    description:
      "Stone furred with green moss, broken from a boulder that has sat in the damp woods for an age. As hard as any other stone.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: 3,
  },
  SANDSTONE: {
    block_type: "SANDSTONE",
    display_name: "Sandstone",
    description:
      "Soft, banded rock of sand pressed hard over the ages, weathered into boulders across the deserts, savannas and beaches. Chips away quicker than stone.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: 2,
  },
  CAMPFIRE: {
    block_type: "CAMPFIRE",
    display_name: "Campfire",
    description:
      "Crossed logs burning inside a ring of stones. Goblins gather round these in their camps; the flames light the night but never burn you — walk straight through if you dare.",
    shape: "campfire",
    solid: false,
    material: "wood",
    hardness: 1,
  },
  WIZARD_TOTEM: {
    block_type: "WIZARD_TOTEM",
    display_name: "Wizard Totem",
    description:
      "A block of dark stone carved with glowing arcane runes, stacked into the totem poles evil wizards raise on their plinths. Solid, and as hard as the stone it was cut from.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: 3,
  },
  DEAD_BUSH: {
    block_type: "DEAD_BUSH",
    display_name: "Dead Bush",
    description:
      "A tangle of dry, leafless twigs clinging to the dust of deserts, savannas and tundra. Brushes aside at a touch.",
    shape: "cross",
    solid: false,
    material: "foliage",
    hardness: 0,
  },
};

export function getBlockTypeDefinition(
  block_type: BlockType,
): IBlockTypeDefinition {
  const definition: IBlockTypeDefinition | undefined =
    BLOCK_TYPE_DEFINITIONS[block_type];
  if (!definition) {
    throw new Error(`Unknown block type: ${block_type}`);
  }
  return definition;
}

/**
 * The uniform scale a block type's instances are drawn at:
 * its `display_scale`, or {@link DEFAULT_BLOCK_DISPLAY_SCALE} when unset.
 */
export function getBlockDisplayScale(block_type: BlockType): number {
  return (
    getBlockTypeDefinition(block_type).display_scale ??
    DEFAULT_BLOCK_DISPLAY_SCALE
  );
}

/**
 * How many growth stages a block type has (see `growth_stages`), or null
 * for a block that never grows.
 */
export function getBlockGrowthStageCount(block_type: BlockType): number | null {
  return getBlockTypeDefinition(block_type).growth_stages ?? null;
}

/** Whether no player can break blocks of a type (see `unbreakable`). */
export function isBlockTypeUnbreakable(block_type: BlockType): boolean {
  return getBlockTypeDefinition(block_type).unbreakable === true;
}

/**
 * The block types that carry a player into another world: the PORTAL
 * block players place, and the dungeon rift (see `@/Dungeons`). Only these
 * may carry a `portal_destination`, and standing in one is a portal
 * contact.
 */
export const PORTAL_BLOCK_TYPES = [
  "PORTAL",
  "DUNGEON_PORTAL",
] as const satisfies readonly BlockType[];

export type PortalBlockType = (typeof PORTAL_BLOCK_TYPES)[number];

export function isPortalBlockType(block_type: BlockType): block_type is PortalBlockType {
  return (PORTAL_BLOCK_TYPES as readonly BlockType[]).includes(block_type);
}

/** Whether blocks of a type carry a facing (see `orientable`). */
export function isOrientableBlockType(block_type: BlockType): boolean {
  return getBlockTypeDefinition(block_type).orientable === true;
}

/**
 * How many slots a container block type holds (see `container_capacity`),
 * or null for a block that holds nothing.
 */
export function getBlockContainerCapacity(block_type: BlockType): number | null {
  return getBlockTypeDefinition(block_type).container_capacity ?? null;
}

/** Whether blocks of a type hold items (carry `contents`). */
export function isContainerBlockType(block_type: BlockType): boolean {
  return getBlockContainerCapacity(block_type) !== null;
}

/** Whether blocks of a type grow or fill over time (carry a growth stage). */
export function isGrowingBlockType(block_type: BlockType): boolean {
  return getBlockGrowthStageCount(block_type) !== null;
}

export function listBlockTypeDefinitions(): IBlockTypeDefinition[] {
  return BLOCK_TYPES.map((block_type) => getBlockTypeDefinition(block_type));
}
