import type { BlockType } from "@lorahworld/common/Blocks";

/**
 * The representative flat color of each voxel block type: what untextured
 * materials (the portal, the stones) and the placement ghost render with,
 * and the base colour the textured cubes' pixel art is built from (see
 * `../textures/pixel-textures.ts`). Kept in the same palette family as the
 * terrain colors so placed blocks read as part of the world: a dirt block
 * matches the dirt cliff bands, sand matches the beaches, stone the rock.
 */
export const BLOCK_TYPE_COLORS: Record<BlockType, string> = {
  DIRT: "#7A5230",
  GRASS_BLOCK: "#3AA02A",
  SAND: "#E8D8A0",
  STONE: "#8A8580",
  WOOD_LOG: "#6E4A24",
  LEAVES: "#2E8B3D",
  PORTAL: "#8B3DCF",
  TALL_GRASS: "#4EA030",
  FLOWER: "#D63434",
  ROSE: "#BE1830",
  TULIP: "#EC609A",
  SUNFLOWER: "#F4C428",
  DAISY: "#F0F0E8",
  BLUEBELL: "#5864D2",
  STONES: "#8A8580",
  BUSH: "#3E8E2E",
  BERRY_BUSH: "#3E8E2E",
  SNOW: "#ECF0F6",
  ICE: "#A0D0EC",
  GRAVEL: "#84807A",
  CACTUS: "#488E3A",
  DEAD_BUSH: "#92683A",
  PINE_LOG: "#5C3A22",
  ACACIA_LOG: "#685C4E",
  JUNGLE_LOG: "#604E28",
  CHERRY_LOG: "#4E302C",
  DEAD_LOG: "#767068",
  PINE_LEAVES: "#26603E",
  ACACIA_LEAVES: "#708E36",
  JUNGLE_LEAVES: "#289634",
  CHERRY_LEAVES: "#EC9EBE",
  CAMPFIRE: "#E07A22",
  WIZARD_TOTEM: "#3E2A5A",
  BIRCH_LOG: "#DAD6CA",
  BIRCH_LEAVES: "#68A43A",
  MOSSY_STONE: "#787C70",
  SANDSTONE: "#DAC084",
  FERN: "#3C8C34",
  MUSHROOM: "#C8322C",
  POPPY: "#E2301E",
  LAVENDER: "#8058BA",
  DANDELION: "#F8D428",
  CORNFLOWER: "#3A62D6",
  ORCHID: "#F078BE",
  LILY: "#F6F4EC",
  EDELWEISS: "#ECEEE6",
  NIGHTSHADE: "#6A3092",
  MAPLE_LOG: "#685848",
  MAPLE_LEAVES: "#CE4024",
  ASPEN_LOG: "#CED4BE",
  ASPEN_LEAVES: "#E8B82A",
  PUMPKIN: "#E07A1E",
  BEE_HIVE: "#DAC28C",
  TILLED_SOIL: "#624026",
  WHEAT: "#D6B648",
  DUNGEON_WALL: "#464248",
  BARROW_WALL: "#5E5C4E",
  WEBBED_WALL: "#5C524A",
  FORGE_WALL: "#282426",
  DUNGEON_GATE: "#2C1E24",
  DUNGEON_PORTAL: "#B0202E",
  CASTLE_WALL: "#3E2428",
  DRAWBRIDGE: "#5C3E24",
  ROYAL_CARPET: "#96182A",
  DEMON_BANNER: "#1E161A",
  DEMON_THRONE: "#2C2226",
  // The Demon King's ramparts are demonstone, shaped
  CASTLE_BATTLEMENT: "#3E2428",
  CASTLE_STAIRS: "#3E2428",
  // The drawbridge's railing is its black oak
  DRAWBRIDGE_RAILING: "#5C3E24",
  // Dressed stone: the bricks' grey a touch cooler and paler than the
  // living rock's, the cobbles a shade darker for their mortar; the shaped
  // masonry is stone bricks
  STONE_BRICKS: "#848482",
  COBBLESTONE: "#76746F",
  STONE_STAIRS: "#848482",
  STONE_BATTLEMENT: "#848482",
  // The oak a chest is built of (its body, see chest-block-appearance.ts)
  CHEST: "#8A5A2E",
  // The woven twigs of a bird's nest (see nest-block-appearance.ts)
  BIRD_NEST: "#7A5634",
  // The crafting stations: oak boards, and dark-stained ones
  WORKBENCH: "#A87C4C",
  ALCHEMY_TABLE: "#5C3C2C",
  OAK_PLANKS: "#B0824F",
  // The fence's post, a shade darker than the planks it is joined from
  // (its cap and rails, see fence-block-appearance.ts)
  OAK_FENCE: "#8A5E36",
  // Still water: a well's deep blue-green
  STILL_WATER: "#2E6A8A",
};

/**
 * The foliage of both bush shapes (a touch darker than the tall grass so a
 * shrub reads as a solid mass rather than more grass) and the berries
 * studding a berry bush — the same red as the berries item's icon.
 */
export const BUSH_FOLIAGE_COLOR = BLOCK_TYPE_COLORS.BUSH;
export const BERRY_COLOR = "#C8283C" as const satisfies string;

/** Leaves (every tree's canopy) render slightly translucent so canopies feel like foliage. */
export const LEAVES_OPACITY = 0.85 as const satisfies number;

/** Ice lets a little light through, so a wall of it reads as ice, not paint. */
export const ICE_OPACITY = 0.9 as const satisfies number;

/** Still water lets more through: the well's stones show through the shallows. */
export const STILL_WATER_OPACITY = 0.78 as const satisfies number;

/**
 * Portals render translucent and self-lit: a gateway should read as energy
 * you can step into, not a solid wall — and stay visible at night, when a
 * purple cube would otherwise vanish into the dark.
 */
export const PORTAL_OPACITY = 0.75 as const satisfies number;
export const PORTAL_EMISSIVE_COLOR = "#B24CFF" as const satisfies string;
export const PORTAL_EMISSIVE_INTENSITY = 0.6 as const satisfies number;

/**
 * A dungeon rift is drawn like a portal but crimson — a tear in the world
 * rather than a gateway someone built — and burns a little brighter, so it
 * catches the eye across a dark field (or a darker dungeon).
 */
export const DUNGEON_PORTAL_EMISSIVE_COLOR = "#FF3030" as const satisfies string;
export const DUNGEON_PORTAL_EMISSIVE_INTENSITY = 0.85 as const satisfies number;

/** How brightly a rift stone's carved runes glow (its texture is its emissive map). */
export const DUNGEON_GATE_EMISSIVE_INTENSITY = 0.5 as const satisfies number;

/**
 * How brightly the Golem Forge's basalt walls glow along their seams (the
 * texture is the emissive map, so the dark stone stays dark).
 */
export const FORGE_WALL_EMISSIVE_INTENSITY = 0.45 as const satisfies number;

/**
 * How brightly the Demon King's demonstone glows along its crimson mortar
 * (the texture is the emissive map; the dark bricks barely show).
 */
export const CASTLE_WALL_EMISSIVE_INTENSITY = 0.35 as const satisfies number;

/** The blocks of demonstone: the Demon King's walls, and his ramparts' battlements and stairs. */
const DEMONSTONE_BLOCK_TYPES: ReadonlySet<BlockType> = new Set<BlockType>([
  "CASTLE_WALL",
  "CASTLE_BATTLEMENT",
  "CASTLE_STAIRS",
]);

/** Whether a block is demonstone, whose mortar glows (`CASTLE_WALL_EMISSIVE_INTENSITY`). */
export function isDemonstone(block_type: BlockType): boolean {
  return DEMONSTONE_BLOCK_TYPES.has(block_type);
}

/**
 * The campfire's parts, baked into its vertex colours: the charred logs,
 * the ring of stones, and the flames — a two-tone blaze, the core drawn
 * self-lit so a camp glows through the night (the campfire lights around
 * the scene use the same flame colour).
 */
export const CAMPFIRE_LOG_COLOR = "#4A3120" as const satisfies string;
export const CAMPFIRE_STONE_COLOR = "#6E6A64" as const satisfies string;
export const CAMPFIRE_FLAME_COLOR = BLOCK_TYPE_COLORS.CAMPFIRE;
export const CAMPFIRE_FLAME_CORE_COLOR = "#FFD24A" as const satisfies string;
export const CAMPFIRE_FLAME_EMISSIVE_INTENSITY = 1.4 as const satisfies number;

/**
 * The pumpkin's parts, baked into its vertex colours: the orange rind
 * (its swatch colour) darkening into the grooves between the ribs, the
 * woody green stem and the leaf lying by it.
 */
export const PUMPKIN_RIND_COLOR = BLOCK_TYPE_COLORS.PUMPKIN;
export const PUMPKIN_GROOVE_COLOR = "#A24A10" as const satisfies string;
export const PUMPKIN_STEM_COLOR = "#5E6A2C" as const satisfies string;
export const PUMPKIN_LEAF_COLOR = "#4E8A2E" as const satisfies string;

/**
 * A wizard totem's runes glow: the face texture is fed back as its own
 * emissive map at this intensity, so the bright runes shine through the
 * dark while the stone between them stays dark.
 */
export const WIZARD_TOTEM_EMISSIVE_INTENSITY = 0.45 as const satisfies number;
