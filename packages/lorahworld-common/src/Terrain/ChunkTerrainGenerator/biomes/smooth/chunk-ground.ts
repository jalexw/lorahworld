// chunk-ground.ts
//
// The biome_v2 ground the planners stand trees, boulders and decorations
// on: each block column of the chunk's tile on its own — dry, level
// columns hold something, in the cell holding their lowest ground — and
// the cells wholly sunk in a slope, which nothing is laid in.

import {
  heightfieldCellGround,
  heightfieldLocalCell,
  heightfieldRestingCellY,
} from "@/Terrain/heightfield";
import type { TBiomeChunkGround } from "../chunk-ground";
import { describeSmoothBiomeChunkTile } from "./chunk-tile";
import { smoothChunkBiome } from "./biome";

export const smoothBiomeChunkGround: TBiomeChunkGround = (seed, chunk_x, chunk_y, chunk_size) => {
  const tile = describeSmoothBiomeChunkTile(seed, chunk_x, chunk_y, chunk_size);
  return {
    biome: smoothChunkBiome(seed, chunk_x, chunk_y, chunk_size),
    restingCellY: (x: number, z: number): number | null => heightfieldRestingCellY(tile, x, z),
    isCellBuried(x: number, y: number, z: number): boolean {
      const local = heightfieldLocalCell(tile, x, z);
      return local !== null && y + 1 <= heightfieldCellGround(tile, local[0], local[1]).min;
    },
  };
};
