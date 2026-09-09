// generator.ts
//
// The biome generator entry, as a factory over a noise tuning (so biome_v1
// and biome_v2 — see generators.ts — share every line of it): one walkable
// surface per chunk, layered cliff faces sealing every border gap (a
// topsoil band one height level deep with STONE below), and the chunk's
// trees and ground decorations as voxel blocks.

import { TERRAIN_DIRECTIONS, type TerrainDefinition } from "@/Terrain/Terrain";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import {
  blockCellKey,
  createWorldBlock,
  type BlockCellKey,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import type { IChunkTerrainGenerator } from "../IChunkTerrainGenerator";
import type { TerrainGeneratorId } from "@/Terrain/TerrainGeneratorId";
import generateUniqueTerrainId from "../generateUniqueTerrainId";
import {
  chunkBorderSegment,
  cliffGapFaceForBorder,
  layeredCliffFacesForGap,
  neighbourChunkCoords,
} from "../chunk-border-helpers";
import { chunkBiome } from "./climate";
import { biomeTopsoilTerrainType } from "./biome-registry";
import { describeBiomeChunkSurface } from "./surface";
import { planChunkTrees } from "./trees";
import { treeBlocks } from "./tree-shapes";
import { planChunkDecorations } from "./decorations";
import type { IBiomeNoiseTuning } from "./noise-tuning";

export interface IBiomeGeneratorVariant {
  id: TerrainGeneratorId;
  display_name: string;
  description: string;
  /** The octaves of every noise field — the scale of the world's features. */
  tuning: IBiomeNoiseTuning;
}

/** A biome generator rolling the shared biome world at `variant.tuning`. */
export function createBiomesTerrainGenerator(
  variant: IBiomeGeneratorVariant,
): IChunkTerrainGenerator {
  const { id, display_name, description, tuning } = variant;
  return {
    id,
    display_name,
    description,
    generateChunkTerrain(chunkCoords, { config, seed, isTerrainIdTaken }) {
      const chunk_size: number = config.chunk_size;
      const chunk_x: number = chunkCoords.x;
      const chunk_y: number = chunkCoords.y;

      const issuedIds = new Set<string>();
      const nextTerrainId = (): string => {
        const terrain_id = generateUniqueTerrainId(
          (candidate) => issuedIds.has(candidate) || isTerrainIdTaken(candidate),
        );
        issuedIds.add(terrain_id);
        return terrain_id;
      };

      const surface = describeBiomeChunkSurface(
        seed,
        chunk_x,
        chunk_y,
        chunk_size,
        tuning,
      );
      const terrains: TerrainDefinition[] = [{ ...surface, id: nextTerrainId() }];

      const topsoil = biomeTopsoilTerrainType(
        chunkBiome(seed, chunk_x, chunk_y, tuning),
      );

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
          tuning,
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
      const plans = planChunkTrees(
        seed,
        chunkCoords.x,
        chunkCoords.y,
        chunk_size,
        tuning,
      );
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
        tuning,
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
}
