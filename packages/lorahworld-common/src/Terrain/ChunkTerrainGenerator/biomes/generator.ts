// generator.ts
//
// The biome_v1 generator entry: one walkable surface per chunk, layered
// cliff faces sealing every border gap (a topsoil band one height level
// deep with STONE below), and the chunk's structures, trees, boulders,
// ground decorations and wild bee hives as voxel blocks.

import { TERRAIN_DIRECTIONS, type TerrainDefinition } from "@/Terrain";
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
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { planChunkTrees } from "./trees";
import { treeBlocks } from "./tree-shapes";
import { planChunkBoulders } from "./boulders";
import { boulderBlocks } from "./boulder-shape";
import { planChunkDecorations } from "./decorations";
import { planChunkStructures, planStructuresOverlappingChunk } from "./structures";
import { planTreeBeeHive } from "./bee-hives";
import type { ITreePlan } from "./tree-shapes";
import {
  isCellInAnyStructureClearing,
  structureBlocksInChunk,
  type IStructurePlan,
} from "@/Structures";

export const BiomesTerrainGenerator: IChunkTerrainGenerator = {
  id: BIOMES_TERRAIN_GENERATOR_ID,
  display_name: "Biomes",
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
    const chunk_size: number = config.chunk_size;
    const blocks: WorldBlockDefinition[] = [];
    const seen = new Set<BlockCellKey>();
    // Structures first: they own their clearing, so no tree or decoration
    // is planted through a campfire or a plinth. A castle reaching in from a
    // chunk behind this one lays its share of blocks here too.
    const structures: IStructurePlan[] = planStructuresOverlappingChunk(
      seed,
      chunkCoords.x,
      chunkCoords.y,
      chunk_size,
    );
    for (const plan of structures) {
      for (const block of structureBlocksInChunk(plan, chunkCoords.x, chunkCoords.y, chunk_size)) {
        seen.add(blockCellKey(block.position[0], block.position[1], block.position[2]));
        blocks.push(block);
      }
    }
    // Trees next. Where two trees crowd each other, wood wins over the
    // other's leaves so no trunk is left with a gap in it.
    const tree_blocks = new Map<BlockCellKey, WorldBlockDefinition>();
    const planted_trees: ITreePlan[] = [];
    // A castle keeps its whole footprint clear, canopies hanging in from
    // outside included
    const castles: IStructurePlan[] = structures.filter((plan) => plan.site !== undefined);
    for (const plan of planChunkTrees(seed, chunkCoords.x, chunkCoords.y, chunk_size)) {
      const tree = treeBlocks(plan);
      if (
        tree.some(
          ({ position: [x, y, z] }) =>
            (y === plan.base_y && isCellInAnyStructureClearing(structures, x, z)) ||
            isCellInAnyStructureClearing(castles, x, z),
        )
      ) {
        continue; // rooted (a trunk, a stem or a root) in a structure's clearing, or reaching into a castle
      }
      planted_trees.push(plan);
      for (const block of tree) {
        const key = blockCellKey(...block.position);
        if (seen.has(key)) {
          continue; // a structure block
        }
        const held = tree_blocks.get(key);
        if (
          !held ||
          (getBlockTypeDefinition(block.block_type).solid &&
            !getBlockTypeDefinition(held.block_type).solid)
        ) {
          tree_blocks.set(key, block);
        }
      }
    }
    for (const [key, block] of tree_blocks) {
      seen.add(key);
      blocks.push(block);
    }
    // Then the boulders, which the planner already keeps clear of the trees;
    // a structure's clearing stays bare of them too.
    for (const plan of planChunkBoulders(seed, chunkCoords.x, chunkCoords.y, chunk_size)) {
      const boulder = boulderBlocks(plan);
      if (
        boulder.some(
          ({ position: [x, y, z] }) =>
            isCellInAnyStructureClearing(structures, x, z) ||
            seen.has(blockCellKey(x, y, z)),
        )
      ) {
        continue;
      }
      for (const block of boulder) {
        seen.add(blockCellKey(...block.position));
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
      if (isCellInAnyStructureClearing(structures, x, z)) {
        continue; // structures keep their clearing bare
      }
      const key = blockCellKey(x, y, z);
      if (seen.has(key)) {
        continue; // never overwrite a tree or boulder block
      }
      seen.add(key);
      blocks.push(createWorldBlock(plan.block_type, plan.cell));
    }
    // Last, the wild bee hives hanging in some trees — in open air, or in
    // place of one of the tree's own leaves, so adding them moved nothing
    // else that was already there.
    const indexByCell = new Map<BlockCellKey, number>(
      blocks.map((block, index) => [blockCellKey(...block.position), index]),
    );
    for (const plan of planted_trees) {
      const hive = planTreeBeeHive(
        plan,
        (x, y, z) => blocks[indexByCell.get(blockCellKey(x, y, z)) ?? -1]?.block_type,
      );
      if (!hive) {
        continue;
      }
      const key = blockCellKey(...hive.position);
      const replaced = indexByCell.get(key);
      if (replaced !== undefined) {
        blocks[replaced] = hive; // the leaf it hangs in place of
      } else {
        indexByCell.set(key, blocks.length);
        blocks.push(hive);
      }
    }
    return blocks;
  },
};

export default BiomesTerrainGenerator;
