// structures.ts
//
// Where the structures of the biome generator stand: at most one per chunk,
// rolled per biome from BIOME_STRUCTURE_CHANCES, on flat land only, never on
// the spawn plaza, never in the starting lands a guarded structure keeps
// clear of, never within STRUCTURE_MIN_CHUNK_DISTANCE chunks of another
// structure, and anchored far enough from the chunk edges that the whole
// structure (its `clear_radius` square) lies inside its chunk — so chunk
// generation stays independent, exactly like trees.
//
// The spacing rule is settled per chunk without generating a single
// neighbour: every chunk that rolls a structure is a *candidate*, each
// candidate draws a priority from the same hash lattice, and a candidate is
// only built if it out-ranks every other candidate within the spacing
// square. Two candidates that close can never both win, whatever order the
// chunks are generated in — and a candidate that loses frees nothing up, so
// the answer never depends on what has been generated already.

import { blockCellIndexAtSurface } from "@/Blocks/Block";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import {
  getStructureDefinition,
  type IStructurePlan,
  type StructureTypeId,
} from "@/Structures";
import { hashLatticePoint } from "../noise";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { STRUCTURE_SEED_OFFSET } from "./constants";
import { chunkBiome } from "./climate";
import { biomeChunkHeightLevel } from "./noise-fields";
import { BIOME_DEFINITIONS } from "./biome-registry";
import { describeBiomeChunkSurface } from "./surface";
import {
  BIOME_STRUCTURE_CHANCES,
  MAX_BIOME_STRUCTURE_CHANCE,
  structureForRoll,
} from "./structure-chances";
import { outranksNearbyStructureCandidates } from "./structure-spacing";

export {
  BIOME_STRUCTURE_CHANCES,
  MAX_BIOME_STRUCTURE_CHANCE,
  STRUCTURE_ORDER,
  listBiomesBuildingStructure,
  structureForRoll,
} from "./structure-chances";
export type { StructureChances } from "./structure-chances";
export {
  chunkStructurePriority,
  outranksNearbyStructureCandidates,
} from "./structure-spacing";
export type { TIsStructureCandidate } from "./structure-spacing";

/** The roll that decides which structure (if any) a chunk wants to build. */
function chunkStructureRoll(
  structure_seed: number,
  chunk_x: number,
  chunk_y: number,
): number {
  return hashLatticePoint(structure_seed, chunk_x * 61 + 7, chunk_y * 67 - 11);
}

/**
 * How far (in chunks) a chunk lies from the world spawn, as the crow flies:
 * a structure with a `spawn_exclusion_chunk_radius` this big or bigger is
 * not built here.
 */
export function chunkDistanceFromSpawn(
  chunk_x: number,
  chunk_y: number,
): number {
  return Math.hypot(chunk_x, chunk_y);
}

/**
 * A chunk's structure before the spacing rule is applied: what it would
 * build if it stood alone. Everything that depends on the chunk itself —
 * its biome, its distance from spawn, its surface — is decided here, so the
 * spacing rule only ever compares chunks that really would build something.
 */
export function chunkStructureCandidate(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): StructureTypeId | null {
  const structure_seed: number = (seed + STRUCTURE_SEED_OFFSET) >>> 0;
  const roll: number = chunkStructureRoll(structure_seed, chunk_x, chunk_y);
  // One hash rules out all but a few chunks in a hundred, which is what
  // makes scanning a neighbour's candidacy cheap enough to do per chunk.
  if (roll >= MAX_BIOME_STRUCTURE_CHANCE) {
    return null;
  }
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return null;
  }
  const biome = chunkBiome(seed, chunk_x, chunk_y);
  if (BIOME_DEFINITIONS[biome].is_water) {
    return null;
  }
  const structure_id: StructureTypeId | null = structureForRoll(
    BIOME_STRUCTURE_CHANCES[biome],
    roll,
  );
  if (!structure_id) {
    return null;
  }
  const definition = getStructureDefinition(structure_id);
  if (
    chunkDistanceFromSpawn(chunk_x, chunk_y) <
    definition.spawn_exclusion_chunk_radius
  ) {
    return null;
  }
  if (chunk_size - definition.clear_radius * 2 <= 0) {
    return null;
  }
  if (
    describeBiomeChunkSurface(seed, chunk_x, chunk_y, chunk_size)
      .geometry_type !== "flat"
  ) {
    return null;
  }
  return structure_id;
}

/**
 * Deterministic structure plans for a chunk: none or one, of a kind the
 * biome rolls, anchored on the chunk's flat surface with its whole clearing
 * inside the chunk. Ramps, water, the spawn plaza, the starting lands,
 * chunks too small to hold the structure and chunks crowded by a
 * better-ranked neighbour all build nothing.
 */
export function planChunkStructures(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): IStructurePlan[] {
  const structure_id: StructureTypeId | null = chunkStructureCandidate(
    seed,
    chunk_x,
    chunk_y,
    chunk_size,
  );
  if (!structure_id) {
    return [];
  }
  const isCandidate = (nx: number, ny: number): boolean =>
    chunkStructureCandidate(seed, nx, ny, chunk_size) !== null;
  if (!outranksNearbyStructureCandidates(seed, chunk_x, chunk_y, isCandidate)) {
    return [];
  }
  const structure_seed: number = (seed + STRUCTURE_SEED_OFFSET) >>> 0;
  const margin: number = getStructureDefinition(structure_id).clear_radius;
  const span: number = chunk_size - margin * 2;
  const hx = hashLatticePoint(structure_seed, chunk_x * 71 + 3, chunk_y * 73 + 5);
  const hz = hashLatticePoint(structure_seed, chunk_y * 79 - 5, chunk_x * 83 - 3);
  const level: number = biomeChunkHeightLevel(seed, chunk_x, chunk_y);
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
