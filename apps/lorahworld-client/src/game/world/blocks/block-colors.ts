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
  DIRT: "#9A6C46",
  GRASS_BLOCK: "#64B046",
  SAND: "#F0E0B0",
  STONE: "#969294",
  WOOD_LOG: "#805836",
  LEAVES: "#4C9640",
  PORTAL: "#8B3DCF",
  TALL_GRASS: "#6CB64A",
  FLOWER: "#D63434",
  ROSE: "#BE1830",
  TULIP: "#EC609A",
  SUNFLOWER: "#F4C428",
  DAISY: "#F0F0E8",
  BLUEBELL: "#5864D2",
  STONES: "#969294",
  BUSH: "#50983E",
  BERRY_BUSH: "#50983E",
  SNOW: "#F0F4FA",
  ICE: "#ACD8F0",
  GRAVEL: "#928C88",
  CACTUS: "#60A24C",
  DEAD_BUSH: "#A47848",
  PINE_LOG: "#6E4830",
  ACACIA_LOG: "#7A6E60",
  JUNGLE_LOG: "#705E38",
  CHERRY_LOG: "#68423E",
  DEAD_LOG: "#807A74",
  PINE_LEAVES: "#36764E",
  ACACIA_LEAVES: "#7E9E42",
  JUNGLE_LEAVES: "#3CA044",
  CHERRY_LEAVES: "#F6B2CE",
  CAMPFIRE: "#E07A22",
  WIZARD_TOTEM: "#3E2A5A",
  BIRCH_LOG: "#EAE6DC",
  BIRCH_LEAVES: "#7CB448",
  MOSSY_STONE: "#8A8C82",
  SANDSTONE: "#E8CE96",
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
  MAPLE_LOG: "#786656",
  MAPLE_LEAVES: "#DA5836",
  ASPEN_LOG: "#E0E4D0",
  ASPEN_LEAVES: "#F0C442",
  PUMPKIN: "#E07A1E",
  BEE_HIVE: "#DAC28C",
  TILLED_SOIL: "#7A5234",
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
  // Dressed stone: the bricks' soft grey a touch paler than the living
  // rock's, the cobbles a shade darker for their mortar; the shaped masonry
  // is stone bricks
  STONE_BRICKS: "#928E92",
  COBBLESTONE: "#8E8A8A",
  STONE_STAIRS: "#928E92",
  STONE_BATTLEMENT: "#928E92",
  // The oak a chest is built of (its body, see chest-block-appearance.ts)
  CHEST: "#8A5A2E",
  // The woven twigs of a bird's nest (see nest-block-appearance.ts)
  BIRD_NEST: "#7A5634",
  // The crafting stations: oak boards, and dark-stained ones
  WORKBENCH: "#A87C4C",
  ALCHEMY_TABLE: "#5C3C2C",
  OAK_PLANKS: "#C49662",
  // The fence's post, a shade darker than the planks it is joined from
  // (its cap and rails, see fence-block-appearance.ts)
  OAK_FENCE: "#A27448",
  // Still water: a well's deep blue-green
  STILL_WATER: "#3A7C9A",
  // The cottage blocks: rosy cherry and creamy birch boards, golden straw,
  // the bookshelf's oak, the rug's rose, the pot's terracotta and the
  // lantern's warm glow
  CHERRY_PLANKS: "#F0B6B0",
  BIRCH_PLANKS: "#EAD8B0",
  HAY_BALE: "#E6C460",
  BOOKSHELF: "#A87A4E",
  WOVEN_RUG: "#E89AA0",
  FLOWER_POT: "#D9825C",
  LANTERN: "#FFC978",
  // The village blocks: dark pine boards, the oak stair cut from the oak
  // planks, golden thatch, kiln-red bricks, creamy plaster and the timber
  // frame's plaster, the window's oak, the barrel's staves, the furniture's
  // oak
  PINE_PLANKS: "#9E6E4A",
  OAK_STAIRS: "#C49662",
  THATCH: "#DEB862",
  THATCH_STAIRS: "#DEB862",
  CLAY_BRICKS: "#C46A52",
  PLASTER: "#F4ECDA",
  TIMBER_FRAME: "#EAE0CA",
  GLASS_WINDOW: "#A87A4E",
  BARREL: "#AE7846",
  OAK_TABLE: "#B88A58",
  OAK_CHAIR: "#A27448",
  // The fountain's pale stone
  FOUNTAIN: "#C9C1B2",
  // The cottagecore decorations: the pantry's oak, the dresser's sage, the
  // quilt's rose, the blanket's gingham red, beeswax, wicker, the tea
  // table's lace, the trellis's roses, and the picket fence's white paint
  PANTRY_SHELF: "#B0805A",
  CROCKERY_DRESSER: "#9DB89A",
  PATCHWORK_QUILT: "#EBA3B4",
  PICNIC_BLANKET: "#D9585E",
  CANDLES: "#FBF1D6",
  PICNIC_BASKET: "#D9B474",
  TEA_TABLE: "#FBF6EC",
  ROSE_TRELLIS: "#F48FB1",
  WHITE_PICKET_FENCE: "#F6F3EC",
  // The castle blocks: mossy, cracked and pale carved stone, the slit's
  // bricks, wrought iron, the banner's faded azure, steel, oak, ivy green and
  // cobweb grey
  MOSSY_STONE_BRICKS: "#7E8E6C",
  CRACKED_STONE_BRICKS: "#8A868A",
  CHISELED_STONE_BRICKS: "#AAA6A2",
  ARROW_SLIT: "#86828A",
  IRON_PORTCULLIS: "#5C5E68",
  HERALDIC_BANNER: "#42628E",
  SUIT_OF_ARMOR: "#A6AEB8",
  WEAPON_RACK: "#8E6038",
  IVY: "#3A7632",
  COBWEB: "#DCDCE2",
  // The bed: its warm red blanket is what you notice across a room
  BED: "#B8433A",
  // The yard blocks: the hedge's deep clipped green, the crate's pale
  // boards and the woodpile's cut ends
  HEDGE: "#3C7638",
  CRATE: "#C89C66",
  WOODPILE: "#A8794C",
};

/**
 * The foliage of both bush shapes (a touch darker than the tall grass so a
 * shrub reads as a solid mass rather than more grass) and the berries
 * studding a berry bush — the same red as the berries item's icon.
 */
export const BUSH_FOLIAGE_COLOR = BLOCK_TYPE_COLORS.BUSH;
export const BERRY_COLOR = "#D63E54" as const satisfies string;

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
