// structures.ts
//
// Where the structures of the biome generator stand: at most one per chunk,
// rolled per biome from BIOME_STRUCTURE_CHANCES, never on the spawn plaza,
// never in the starting lands a structure keeps clear of, never within
// STRUCTURE_MIN_CHUNK_DISTANCE chunks of another structure. A fixed
// structure (a camp, a totem) stands on flat land, anchored far enough from
// the chunk edges that the whole structure (its `clear_radius` square) lies
// inside its chunk — so chunk generation stays independent, exactly like
// trees. A castle's footprint starts in the chunk that rolled it and spans
// several more (see `castle-sites.ts`): every chunk asks the chunks behind
// it which castles reach into it (`planStructuresOverlappingChunk`), which
// is just as independent of generation order. A village is rolled and
// placed like a castle (see `village-sites.ts`). The spawn town is never
// rolled: chunk (0, 0) plans it, on the spawn plaza, and every chunk its
// footprint covers finds it there.
//
// The spacing rule is settled per chunk without generating a single
// neighbour: every chunk that rolls a structure is a *candidate*, each
// candidate draws a priority from the same hash lattice, and a candidate is
// only built if it out-ranks every other candidate within the spacing
// square. Two candidates that close can never both win, whatever order the
// chunks are generated in — and a candidate that loses frees nothing up, so
// the answer never depends on what has been generated already.

import {
  castleSiteSpanChunks,
  getStructureDefinition,
  listStructureDefinitions,
  structureFootprint,
  type IStructurePlan,
  type StructureTypeId,
} from "@/Structures";
import { hashLatticePoint } from "../noise";
import { isSpawnPlazaChunk } from "../hills-terrain-generator";
import { STRUCTURE_SEED_OFFSET } from "./constants";
import { BIOME_DEFINITIONS } from "./biome-registry";
import {
  terracedBiomeStructureGround,
  type IBiomeStructureGround,
} from "./chunk-ground";
import {
  BIOME_STRUCTURE_CHANCES,
  MAX_BIOME_STRUCTURE_CHANCE,
  structureForRoll,
} from "./structure-chances";
import { outranksNearbyStructureCandidates } from "./structure-spacing";
import { chunkDistanceFromSpawn, planBiomeCastleSite } from "./castle-sites";
import { planBiomeSpawnTown, planBiomeVillageSite } from "./village-sites";
import { villageSiteSpanChunks } from "@/Villages/village-site";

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

export { chunkDistanceFromSpawn } from "./castle-sites";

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
  ground: IBiomeStructureGround = terracedBiomeStructureGround,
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
  const biome = ground.biome(seed, chunk_x, chunk_y, chunk_size);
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
  if (definition.layout === "castle") {
    // A castle judges the ground under its whole footprint instead
    return planBiomeCastleSite(definition, seed, chunk_x, chunk_y, chunk_size, ground)
      ? structure_id
      : null;
  }
  if (definition.layout === "village") {
    // ...and so does a village
    return planBiomeVillageSite(definition, seed, chunk_x, chunk_y, chunk_size, ground)
      ? structure_id
      : null;
  }
  if (chunk_size - definition.clear_radius * 2 <= 0) {
    return null;
  }
  if (!ground.holdsFixedStructure(seed, chunk_x, chunk_y, chunk_size)) {
    return null;
  }
  return structure_id;
}

/**
 * Deterministic structure plans for a chunk: none or one, of a kind the
 * biome rolls — a fixed structure anchored on the chunk's flat surface
 * with its whole clearing inside the chunk, or a castle whose footprint
 * starts in it. Ramps (for a fixed structure), water, the spawn plaza, the
 * starting lands, chunks too small to hold the structure and chunks crowded
 * by a better-ranked neighbour all build nothing.
 */
export function planChunkStructures(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  ground: IBiomeStructureGround = terracedBiomeStructureGround,
): IStructurePlan[] {
  if (chunk_x === 0 && chunk_y === 0) {
    // The spawn plaza's middle chunk plans the spawn town, and nothing else
    return [planBiomeSpawnTown(seed, chunk_size, ground)];
  }
  const structure_id: StructureTypeId | null = chunkStructureCandidate(
    seed,
    chunk_x,
    chunk_y,
    chunk_size,
    ground,
  );
  if (!structure_id) {
    return [];
  }
  const isCandidate = (nx: number, ny: number): boolean =>
    chunkStructureCandidate(seed, nx, ny, chunk_size, ground) !== null;
  if (!outranksNearbyStructureCandidates(seed, chunk_x, chunk_y, isCandidate)) {
    return [];
  }
  const definition = getStructureDefinition(structure_id);
  if (definition.layout === "castle") {
    const castle = planBiomeCastleSite(definition, seed, chunk_x, chunk_y, chunk_size, ground);
    return castle ? [castle] : [];
  }
  if (definition.layout === "village") {
    const village = planBiomeVillageSite(definition, seed, chunk_x, chunk_y, chunk_size, ground);
    return village ? [village] : [];
  }
  const structure_seed: number = (seed + STRUCTURE_SEED_OFFSET) >>> 0;
  const margin: number = definition.clear_radius;
  const span: number = chunk_size - margin * 2;
  const hx = hashLatticePoint(structure_seed, chunk_x * 71 + 3, chunk_y * 73 + 5);
  const hz = hashLatticePoint(structure_seed, chunk_y * 79 - 5, chunk_x * 83 - 3);
  const anchor_x: number = chunk_x * chunk_size + margin + Math.floor(hx * span);
  const anchor_z: number = chunk_y * chunk_size + margin + Math.floor(hz * span);
  return [
    {
      structure_id,
      anchor: [
        anchor_x,
        ground.fixedStructureCellY(seed, chunk_x, chunk_y, chunk_size, anchor_x, anchor_z),
        anchor_z,
      ],
    },
  ];
}

/**
 * How many chunks back (west and north) a chunk looks for structures that
 * reach into it: 1 for the fixed structures, which never leave their
 * chunk, more for a castle's or a rolled village's footprint (the spawn
 * town, planned at the origin, is found apart).
 */
export function structureSpanChunks(chunk_size: number): number {
  return Math.max(
    1,
    ...listStructureDefinitions().map((definition) =>
      definition.layout === "castle"
        ? castleSiteSpanChunks(definition, chunk_size)
        : definition.layout === "village" && definition.structure_id !== "town"
          ? villageSiteSpanChunks(definition, chunk_size)
          : 1,
    ),
  );
}

function overlapsChunk(plan: IStructurePlan, chunk_x: number, chunk_y: number, chunk_size: number): boolean {
  const footprint = structureFootprint(plan);
  const min_x: number = chunk_x * chunk_size;
  const min_z: number = chunk_y * chunk_size;
  return (
    footprint.max_x >= min_x &&
    footprint.max_z >= min_z &&
    footprint.min_x < min_x + chunk_size &&
    footprint.min_z < min_z + chunk_size
  );
}

/**
 * Every planned structure whose footprint reaches into a chunk: its own,
 * and the castles of the chunks behind it that span this far.
 */
export function planStructuresOverlappingChunk(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  ground: IBiomeStructureGround = terracedBiomeStructureGround,
): IStructurePlan[] {
  const span: number = structureSpanChunks(chunk_size);
  const plans: IStructurePlan[] = [];
  for (let dy = 0; dy < span; dy++) {
    for (let dx = 0; dx < span; dx++) {
      if (chunk_x - dx === 0 && chunk_y - dy === 0) {
        continue; // the spawn town, found below
      }
      for (const plan of planChunkStructures(seed, chunk_x - dx, chunk_y - dy, chunk_size, ground)) {
        if (overlapsChunk(plan, chunk_x, chunk_y, chunk_size)) {
          plans.push(plan);
        }
      }
    }
  }
  const town = planBiomeSpawnTown(seed, chunk_size, ground);
  if (overlapsChunk(town, chunk_x, chunk_y, chunk_size)) {
    plans.push(town);
  }
  return plans;
}
