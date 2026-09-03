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
  STONES: "#8A8580",
};

/** Leaves render slightly translucent so canopies feel like foliage. */
export const LEAVES_OPACITY = 0.85 as const satisfies number;

/**
 * Portals render translucent and self-lit: a gateway should read as energy
 * you can step into, not a solid wall — and stay visible at night, when a
 * purple cube would otherwise vanish into the dark.
 */
export const PORTAL_OPACITY = 0.75 as const satisfies number;
export const PORTAL_EMISSIVE_COLOR = "#B24CFF" as const satisfies string;
export const PORTAL_EMISSIVE_INTENSITY = 0.6 as const satisfies number;
