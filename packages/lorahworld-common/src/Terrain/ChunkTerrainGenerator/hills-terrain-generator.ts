// hills-terrain-generator.ts
//
// Procedural rolling-hills terrain. Every chunk gets a height level from
// deterministic, seeded value noise; each chunk's surface is either flat or a
// ramp (shallow for a 1-level climb, steep for a 2-level climb) towards a
// higher neighbour. Wherever adjacent surfaces leave a vertical gap at a
// chunk border, a cliff face is emitted to seal it. Because both sides of a
// border evaluate the same noise field, each face is emitted exactly once (by
// the higher chunk).

import {
  oppositeTerrainDirection,
  TERRAIN_DIRECTIONS,
  type SurfaceTerrainDefinition,
  type TerrainDefinition,
  type TerrainDirection,
  type TerrainType,
} from "@/Terrain";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import { fractalValueNoise2d, type INoiseOctave } from "./noise";
import type { IChunkTerrainGenerator } from "./IChunkTerrainGenerator";
import generateUniqueTerrainId from "./generateUniqueTerrainId";
import BLANK_EXAMPLE_UUID from "@/blank-example-uuid";
import {
  chunkBorderSegment,
  cliffGapFaceForBorder,
  neighbourChunkCoords,
} from "./chunk-border-helpers";

export const HILLS_TERRAIN_GENERATOR_ID = "hills_v1" as const;

/** All water is one level below the grass plains and stays flat */
export const OCEAN_HEIGHT_LEVEL = -1 as const satisfies number;
/** Highest land plateau level the generator will produce */
export const MAX_LAND_HEIGHT_LEVEL = 6 as const satisfies number;
/** Land at or above this level is bare rock instead of grass */
export const STONE_MIN_HEIGHT_LEVEL = 4 as const satisfies number;
/**
 * Chunks within this Chebyshev radius of the origin are forced to flat grass
 * at level 0 so that freshly spawned players always start on level ground —
 * in the biome worlds, the spawn town's (see `@/Structures`' `town`).
 */
export const SPAWN_PLAZA_CHUNK_RADIUS = 4 as const satisfies number;

const MIN_RAW_HEIGHT_LEVEL = -2;
const HEIGHT_LEVEL_BAND_COUNT = MAX_LAND_HEIGHT_LEVEL - MIN_RAW_HEIGHT_LEVEL + 1;

// Noise periods are measured in chunks: a large octave shapes hills spanning
// many chunks; a small octave adds local variation (ledges and cliffs).
const HILL_NOISE_OCTAVES: readonly INoiseOctave[] = [
  { period: 8, amplitude: 0.65 },
  { period: 3, amplitude: 0.35 },
];

export function isSpawnPlazaChunk(chunk_x: number, chunk_y: number): boolean {
  return (
    Math.abs(chunk_x) <= SPAWN_PLAZA_CHUNK_RADIUS &&
    Math.abs(chunk_y) <= SPAWN_PLAZA_CHUNK_RADIUS
  );
}

// Value noise clusters around 0.5; stretching the contrast makes the low
// (ocean) and high (stone peak) bands actually appear in the world.
const NOISE_CONTRAST = 2.2;

/** Quantized terrain height level for a chunk (deterministic in the seed) */
export function chunkHeightLevel(
  seed: number,
  chunk_x: number,
  chunk_y: number,
): number {
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return 0;
  }
  const noise = fractalValueNoise2d(
    seed,
    chunk_x,
    chunk_y,
    HILL_NOISE_OCTAVES,
  );
  const shaped = Math.min(
    Math.max((noise - 0.5) * NOISE_CONTRAST + 0.5, 0),
    0.999999,
  );
  const level =
    Math.floor(shaped * HEIGHT_LEVEL_BAND_COUNT) + MIN_RAW_HEIGHT_LEVEL;
  if (level < 0) {
    return OCEAN_HEIGHT_LEVEL;
  }
  return Math.min(level, MAX_LAND_HEIGHT_LEVEL);
}

// Surface descriptors carry a placeholder id so they can be evaluated
// geometrically before a real unique id is assigned.
const PLACEHOLDER_TERRAIN_ID = BLANK_EXAMPLE_UUID;

/**
 * The walkable surface (flat or ramp) of a chunk, with a placeholder id.
 * Pure function of the seed and chunk coordinates, so neighbouring chunks can
 * be described without generating them.
 */
export function describeChunkSurface(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): SurfaceTerrainDefinition {
  const level = chunkHeightLevel(seed, chunk_x, chunk_y);
  const base = {
    type: "terrain",
    id: PLACEHOLDER_TERRAIN_ID,
    width: chunk_size,
    length: chunk_size,
    origin: [
      chunk_x * chunk_size,
      level * TERRAIN_HEIGHT_STEP,
      chunk_y * chunk_size,
    ] as [number, number, number],
  } as const;

  if (level === OCEAN_HEIGHT_LEVEL) {
    return { ...base, geometry_type: "flat", terrain_type: "OCEAN" };
  }

  const terrain_type: TerrainType =
    level >= STONE_MIN_HEIGHT_LEVEL ? "STONE" : "GRASS";

  // The spawn plaza must stay level ground even when bordered by hills
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return { ...base, geometry_type: "flat", terrain_type };
  }

  const neighbourLevels: Record<TerrainDirection, number> = {
    north: chunkHeightLevel(seed, chunk_x, chunk_y - 1),
    south: chunkHeightLevel(seed, chunk_x, chunk_y + 1),
    east: chunkHeightLevel(seed, chunk_x + 1, chunk_y),
    west: chunkHeightLevel(seed, chunk_x - 1, chunk_y),
  };

  // A chunk becomes a ramp when there is exactly one unambiguous climb of 1-2
  // levels next to it (and the opposite neighbour does not also rise above
  // it). Anything steeper, or any ambiguous junction, stays flat and gets
  // sealed with cliff faces instead.
  const rampDirections = TERRAIN_DIRECTIONS.filter(
    (direction): boolean => {
      const rise = neighbourLevels[direction] - level;
      return (
        (rise === 1 || rise === 2) &&
        neighbourLevels[oppositeTerrainDirection(direction)] <= level
      );
    },
  );

  if (rampDirections.length === 1) {
    const ascending: TerrainDirection = rampDirections[0]!;
    const riseLevels = neighbourLevels[ascending] - level;
    return {
      ...base,
      geometry_type: riseLevels === 1 ? "shallow_ramp" : "steep_ramp",
      terrain_type,
      ascending,
      rise: riseLevels * TERRAIN_HEIGHT_STEP,
    };
  }

  return { ...base, geometry_type: "flat", terrain_type };
}

// Border segments, neighbour coordinates, and gap sealing are shared with
// the other chunk generators; re-exported here because this generator's
// tests (and any external callers) historically imported them from this
// module.
export { cliffGapFaceForBorder } from "./chunk-border-helpers";

export const HillsTerrainGenerator: IChunkTerrainGenerator = {
  id: HILLS_TERRAIN_GENERATOR_ID,
  display_name: "Rolling Hills",
  description:
    "Seeded value-noise hills: flat grass plateaus joined by walkable ramps, " +
    "cliff faces sealing every sheer drop, flat ocean in the lowlands and " +
    "bare stone on the highest hilltops.",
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

    const surface = describeChunkSurface(seed, chunk_x, chunk_y, chunk_size);
    const terrains: TerrainDefinition[] = [{ ...surface, id: nextTerrainId() }];

    for (const side of TERRAIN_DIRECTIONS) {
      const [neighbour_x, neighbour_y] = neighbourChunkCoords(
        chunk_x,
        chunk_y,
        side,
      );
      const neighbour = describeChunkSurface(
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
        terrains.push({ ...face, id: nextTerrainId() });
      }
    }

    return terrains;
  },
};

export default HillsTerrainGenerator;
