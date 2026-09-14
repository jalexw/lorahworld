// structures.ts
//
// Where the structures of the biome generator stand: at most one per chunk,
// rolled per biome from BIOME_STRUCTURE_CHANCES, on flat land only, never
// on the spawn plaza, and anchored far enough from the chunk edges that the
// whole structure (its `clear_radius` square) lies inside its chunk — so
// chunk generation stays independent, exactly like trees.

import { blockCellIndexAtSurface } from "@/Blocks/Block";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import {
  getStructureDefinition,
  structureTypeIds,
  type IStructurePlan,
  type StructureTypeId,
} from "@/Structures";
import { hashLatticePoint } from "../noise";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { STRUCTURE_SEED_OFFSET } from "./constants";
import { chunkBiome } from "./climate";
import { biomeChunkHeightLevel } from "./noise-fields";
import { BIOME_DEFINITIONS, type BiomeId } from "./biome-registry";
import { describeBiomeChunkSurface } from "./surface";

type StructureChances = Readonly<Partial<Record<StructureTypeId, number>>>;

/** Water and the shores build nothing. */
const NO_STRUCTURES: StructureChances = {};

/**
 * The chance, per chunk of a biome, that it is built on — one structure at
 * most, the roll shared between the kinds in `STRUCTURE_ORDER`. Exported so
 * the wiki can quote which biomes each structure haunts. Goblins camp in
 * the greener lowlands; wizards raise their totems in bleaker places.
 */
export const BIOME_STRUCTURE_CHANCES: Record<BiomeId, StructureChances> = {
  ocean: NO_STRUCTURES,
  frozen_ocean: NO_STRUCTURES,
  beach: NO_STRUCTURES,
  stony_shore: NO_STRUCTURES,
  desert: { wizard_totem: 0.03 },
  plains: { goblin_camp: 0.05, wizard_totem: 0.02 },
  forest: { goblin_camp: 0.04, wizard_totem: 0.02 },
  cherry_grove: { goblin_camp: 0.02 },
  dead_forest: { goblin_camp: 0.05, wizard_totem: 0.06 },
  savanna: { goblin_camp: 0.05, wizard_totem: 0.02 },
  jungle: { goblin_camp: 0.03 },
  tundra: { wizard_totem: 0.04 },
  taiga: { goblin_camp: 0.03, wizard_totem: 0.02 },
  mountains: { wizard_totem: 0.04 },
  snowy_mountains: { wizard_totem: 0.03 },
};

/**
 * The order the kinds share a chunk's roll in. Part of a world's seed like
 * `DECORATION_ORDER`: append new kinds so existing worlds' structures stay
 * where they are.
 */
export const STRUCTURE_ORDER: readonly StructureTypeId[] = structureTypeIds;

/** The biomes a structure can be rolled in (for the wiki). */
export function listBiomesBuildingStructure(
  structure_id: StructureTypeId,
): BiomeId[] {
  return (Object.keys(BIOME_STRUCTURE_CHANCES) as BiomeId[]).filter(
    (biome) => (BIOME_STRUCTURE_CHANCES[biome][structure_id] ?? 0) > 0,
  );
}

/**
 * Which structure (if any) a roll in [0, 1) builds for a biome: the kinds
 * in `STRUCTURE_ORDER` each take their chance's slice of the roll in turn.
 */
export function structureForRoll(
  chances: StructureChances,
  roll: number,
): StructureTypeId | null {
  let threshold = 0;
  for (const structure_id of STRUCTURE_ORDER) {
    threshold += chances[structure_id] ?? 0;
    if (roll < threshold) {
      return structure_id;
    }
  }
  return null;
}

/**
 * Deterministic structure plans for a chunk: none or one, of a kind the
 * biome rolls, anchored on the chunk's flat surface with its whole clearing
 * inside the chunk. Ramps, water, the spawn plaza and chunks too small to
 * hold the structure build nothing.
 */
export function planChunkStructures(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): IStructurePlan[] {
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return [];
  }
  const biome = chunkBiome(seed, chunk_x, chunk_y);
  if (BIOME_DEFINITIONS[biome].is_water) {
    return [];
  }
  const structure_seed = (seed + STRUCTURE_SEED_OFFSET) >>> 0;
  const roll = hashLatticePoint(structure_seed, chunk_x * 61 + 7, chunk_y * 67 - 11);
  const structure_id = structureForRoll(BIOME_STRUCTURE_CHANCES[biome], roll);
  if (!structure_id) {
    return [];
  }
  const surface = describeBiomeChunkSurface(seed, chunk_x, chunk_y, chunk_size);
  if (surface.geometry_type !== "flat") {
    return [];
  }
  const margin = getStructureDefinition(structure_id).clear_radius;
  const span = chunk_size - margin * 2;
  if (span <= 0) {
    return [];
  }
  const hx = hashLatticePoint(structure_seed, chunk_x * 71 + 3, chunk_y * 73 + 5);
  const hz = hashLatticePoint(structure_seed, chunk_y * 79 - 5, chunk_x * 83 - 3);
  const level = biomeChunkHeightLevel(seed, chunk_x, chunk_y);
  return [
    {
      structure_id,
      anchor: [
        chunk_x * chunk_size + margin + Math.floor(hx * span),
        blockCellIndexAtSurface(level * TERRAIN_HEIGHT_STEP),
        chunk_y * chunk_size + margin + Math.floor(hz * span),
      ],
    },
  ];
}
