import type { TerrainType } from "@lorahworld/common/Terrain";

/**
 * The representative flat colour of each terrain type — the base colour its
 * pixel-art texture is built from (see `../textures/pixel-textures.ts`),
 * for anything that needs a single swatch per material (UI, previews).
 * In-world terrain renders the textures, not these.
 */
export const TERRAIN_TYPE_COLORS: Record<TerrainType, string> = {
  GRASS: "#64B046",
  OCEAN: "#7CC4D6",
  STONE: "#969294",
  SAND: "#F0E0B0",
  DIRT: "#9A6C46",
  SNOW: "#F0F4FA",
  ICE: "#ACD8F0",
  GRAVEL: "#928C88",
  DRY_GRASS: "#C4B060",
  AUTUMN_GRASS: "#B08C4A",
  COBBLESTONE: "#A69C8E",
};

/** Walkable surfaces show their texture as authored. */
export const TERRAIN_SURFACE_TINT = "#FFFFFF";

/**
 * Cliff faces are drawn from the same textures as the layer they expose but
 * darkened for depth contrast against the sunlit surfaces above them.
 */
export const CLIFF_FACE_TINT = "#8E8E8E";
