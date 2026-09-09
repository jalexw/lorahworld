// generator.ts
//
// The biome_v1 generator entry: one walkable surface per chunk, layered
// cliff faces sealing every border gap (a topsoil band one height level
// deep with STONE below), and the chunk's trees and ground decorations as
// voxel blocks.

import { TERRAIN_DIRECTIONS, type TerrainDefinition } from "@/Terrain/Terrain";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import {
  blockCellKey,
  createWorldBlock,
  type BlockCellKey,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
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
import { planChunkTrees } from "./trees";
import { treeBlocks } from "./tree-shapes";
import { planChunkDecorations } from "./decorations";

export const BiomesTerrainGenerator: IChunkTerrainGenerator = {
  id: BIOMES_TERRAIN_GENERATOR_ID,
  display_name: "Biomes",
  description:
    "Three seeded noise fields shape every chunk: elevation carves oceans, " +
    "shores and mountains, while temperature and moisture split the land " +
    "into cold tundra and taiga, temperate plains, forest and desert, and " +
    "hot savanna and jungle — with voxel trees, cactus columns, meadows of " +
    "grass and flowers, snow and ice in the cold, and layered cliffs " +
    "showing the stone beneath the topsoil.",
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
  generateChunkBlocks(chunkCoords, { config, seed }) {
    const chunk_size: number = config.chunk_size;
    const plans = planChunkTrees(seed, chunkCoords.x, chunkCoords.y, chunk_size);
    const blocks: WorldBlockDefinition[] = [];
    const seen = new Set<BlockCellKey>();
    for (const plan of plans) {
      for (const block of treeBlocks(plan)) {
        const key = blockCellKey(
          block.position[0],
          block.position[1],
          block.position[2],
        );
        if (seen.has(key)) {
          continue; // overlapping canopies between two trees
        }
        seen.add(key);
        blocks.push(block);
      }
    }
    for (const plan of planChunkDecorations(
      seed,
      chunkCoords.x,
      chunkCoords.y,
      chunk_size,
    )) {
      const [x, y, z] = plan.cell;
      const key = blockCellKey(x, y, z);
      if (seen.has(key)) {
        continue; // never overwrite a tree block
      }
      seen.add(key);
      blocks.push(createWorldBlock(plan.block_type, plan.cell));
    }
    return blocks;
  },
};

export default BiomesTerrainGenerator;
