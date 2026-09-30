import type { TerrainType } from "@lorahworld/common/Terrain";

/**
 * The representative flat colour of each terrain type — the base colour its
 * pixel-art texture is built from (see `../textures/pixel-textures.ts`),
 * for anything that needs a single swatch per material (UI, previews).
 * In-world terrain renders the textures, not these.
 */
export const TERRAIN_TYPE_COLORS: Record<TerrainType, string> = {
  GRASS: "#3AA02A",
  OCEAN: "#6EBACE",
  STONE: "#8A8580",
  SAND: "#E8D8A0",
  DIRT: "#7A5230",
  SNOW: "#ECF0F6",
  ICE: "#A0D0EC",
  GRAVEL: "#84807A",
  DRY_GRASS: "#B0A04A",
  AUTUMN_GRASS: "#9E7C38",
};

/** Walkable surfaces show their texture as authored. */
export const TERRAIN_SURFACE_TINT = "#FFFFFF";

/**
 * Cliff faces are drawn from the same textures as the layer they expose but
 * darkened for depth contrast against the sunlit surfaces above them.
 */
export const CLIFF_FACE_TINT = "#8E8E8E";
