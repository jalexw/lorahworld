import type { TerrainType } from "@lorahworld/common/Terrain";

export const TERRAIN_TYPE_COLORS: Record<TerrainType, string> = {
  GRASS: "#00A619",
  OCEAN: "#7CC0CF",
  STONE: "#8A8580",
  SAND: "#E8D8A0",
  DIRT: "#7A5230",
};

/** Cliff faces are drawn darker than walkable stone for depth contrast */
export const CLIFF_FACE_COLOR = "#6F6A64";
