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

/**
 * Portals render translucent and self-lit: a gateway should read as energy
 * you can step into, not a solid wall — and stay visible at night, when a
 * purple cube would otherwise vanish into the dark.
 */
export const PORTAL_OPACITY = 0.75 as const satisfies number;
export const PORTAL_EMISSIVE_COLOR = "#B24CFF" as const satisfies string;
export const PORTAL_EMISSIVE_INTENSITY = 0.6 as const satisfies number;
