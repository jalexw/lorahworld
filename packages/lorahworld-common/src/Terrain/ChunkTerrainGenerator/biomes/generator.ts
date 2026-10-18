// generator.ts
//
// The biome_v1 generator entry (the terraced biome world, kept for the
// worlds generated with it — new worlds take the smooth biome_v2): one
// walkable surface per chunk, layered
// cliff faces sealing every border gap (a topsoil band one height level
// deep with STONE below), and the chunk's structures, trees, boulders,
// ground decorations and wild bee hives as voxel blocks.

import { TERRAIN_DIRECTIONS, type TerrainDefinition } from "@/Terrain";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import type { IChunkTerrainGenerator } from "../IChunkTerrainGenerator";
import generateUniqueTerrainId from "../generateUniqueTerrainId";
import {
  chunkBorderSegment,
  cliffGapFaceForBorder,
  layeredCliffFacesForGap,
  neighbourChunkCoords,
} from "../chunk-border-helpers";
import { BIOMES_TERRAIN_GENERATOR_ID } from "./constants";
import { chunkBiome } from "./climate";
import { biomeTopsoilTerrainType } from "./biome-registry";
import { describeBiomeChunkSurface } from "./surface";
import { planChunkStructures } from "./structures";
import { generateBiomeChunkBlocks } from "./chunk-blocks";

export const BiomesTerrainGenerator: IChunkTerrainGenerator = {
  id: BIOMES_TERRAIN_GENERATOR_ID,
  display_name: "Terraced Biomes",
  description:
    "Three seeded noise fields shape every chunk: elevation carves oceans, " +
    "shores and mountains, while temperature and moisture split the land " +
    "into cold tundra and taiga, temperate plains, forest and desert, and " +
    "hot savanna and jungle — with voxel trees great and small (branching " +
    "giants, tall spruces, forked acacias, birch clumps), cactus columns and " +
    "saguaros, mossy and snow-capped boulders, meadows of grass and flowers, " +
    "ferns and mushrooms on the woodland floor, snow and ice in the cold, " +
    "layered cliffs showing the stone beneath the topsoil, the odd " +
    "goblin camp or wizard totem with its guards, and, far from spawn, " +
    "abandoned castles crumbling on their plinths with loot chests inside.",
  generateChunkTerrain(chunkCoords, { config, seed, isTerrainIdTaken }) {
    const chunk_size: number = config.chunk_size;
    const chunk_x: number = chunkCoords.x;
    const chunk_y: number = chunkCoords.y;

    const issuedIds = new Set<string>();
    const nextTerrainId = (): string => {
      const id = generateUniqueTerrainId(
        (candidate) => issuedIds.has(candidate) || isTerrainIdTaken(candidate),
      );
      issuedIds.add(id);
      return id;
    };

    const surface = describeBiomeChunkSurface(
      seed,
      chunk_x,
      chunk_y,
      chunk_size,
    );
    const terrains: TerrainDefinition[] = [{ ...surface, id: nextTerrainId() }];

    const topsoil = biomeTopsoilTerrainType(chunkBiome(seed, chunk_x, chunk_y));

    for (const side of TERRAIN_DIRECTIONS) {
      const [neighbour_x, neighbour_y] = neighbourChunkCoords(
        chunk_x,
        chunk_y,
        side,
      );
      const neighbour = describeBiomeChunkSurface(
        seed,
        neighbour_x,
        neighbour_y,
        chunk_size,
      );
      const face = cliffGapFaceForBorder(
        surface,
        neighbour,
        side,
        chunkBorderSegment(chunk_x, chunk_y, chunk_size, side),
      );
      if (face) {
        // The face belongs to the higher chunk (this one), so the topsoil
        // band shows what lies directly beneath THIS chunk's surface, with
        // stone beneath it.
        for (const layer of layeredCliffFacesForGap(
          face,
          topsoil,
          TERRAIN_HEIGHT_STEP,
        )) {
          terrains.push({ ...layer, id: nextTerrainId() });
        }
      }
    }

    return terrains;
  },
  planChunkStructures(chunkCoords, { config, seed }) {
    return planChunkStructures(
      seed,
      chunkCoords.x,
      chunkCoords.y,
      config.chunk_size,
    );
  },
  generateChunkBlocks(chunkCoords, { config, seed }) {
    return generateBiomeChunkBlocks(seed, chunkCoords.x, chunkCoords.y, config.chunk_size);
  },
};

export default BiomesTerrainGenerator;
