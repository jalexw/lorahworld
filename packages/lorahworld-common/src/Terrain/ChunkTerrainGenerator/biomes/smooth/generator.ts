// generator.ts
//
// The biome_v2 generator entry: one smooth heightfield tile per chunk (no
// cliffs to seal — neighbouring tiles share their border vertices), the
// sea standing in every hollow below SEA_LEVEL, and the same structures,
// trees, boulders, decorations and bee hives as biome_v1, stood on the
// smooth ground.

import type { IChunkTerrainGenerator } from "../../IChunkTerrainGenerator";
import generateUniqueTerrainId from "../../generateUniqueTerrainId";
import { planChunkStructures } from "../structures";
import { generateBiomeChunkBlocks, type IBiomeChunkGrounds } from "../chunk-blocks";
import { SMOOTH_BIOMES_TERRAIN_GENERATOR_ID } from "./constants";
import { describeSmoothBiomeChunkTile } from "./chunk-tile";
import { smoothBiomeChunkGround } from "./chunk-ground";
import { smoothBiomeStructureGround } from "./structure-ground";

const SMOOTH_GROUNDS: IBiomeChunkGrounds = {
  ground: smoothBiomeChunkGround,
  structure_ground: smoothBiomeStructureGround,
};

export const SmoothBiomesTerrainGenerator: IChunkTerrainGenerator = {
  id: SMOOTH_BIOMES_TERRAIN_GENERATOR_ID,
  display_name: "Biomes",
  description:
    "Rolling, curving ground shaped by three seeded noise fields: gentle " +
    "hills and valleys, ridged mountains, and seas and lakes filling every " +
    "hollow — shallows to wade along the shore, deep water to drown in " +
    "further out, frozen over in the cold. Temperature and moisture split " +
    "the land into tundra and taiga, plains, forest and desert, savanna and " +
    "jungle, autumn woods, cherry groves and dead forests, with voxel trees " +
    "great and small, boulders, meadows of grass and flowers, goblin camps " +
    "and wizard totems on levelled clearings, and, far from spawn, " +
    "abandoned castles crumbling on their plinths with loot chests inside.",
  generateChunkTerrain(chunkCoords, { config, seed, isTerrainIdTaken }) {
    const tile = describeSmoothBiomeChunkTile(seed, chunkCoords.x, chunkCoords.y, config.chunk_size);
    return [
      {
        ...tile,
        origin: [...tile.origin],
        heights: [...tile.heights],
        id: generateUniqueTerrainId(isTerrainIdTaken),
      },
    ];
  },
  planChunkStructures(chunkCoords, { config, seed }) {
    return planChunkStructures(
      seed,
      chunkCoords.x,
      chunkCoords.y,
      config.chunk_size,
      smoothBiomeStructureGround,
    );
  },
  generateChunkBlocks(chunkCoords, { config, seed }) {
    return generateBiomeChunkBlocks(
      seed,
      chunkCoords.x,
      chunkCoords.y,
      config.chunk_size,
      SMOOTH_GROUNDS,
    );
  },
};

export default SmoothBiomesTerrainGenerator;
