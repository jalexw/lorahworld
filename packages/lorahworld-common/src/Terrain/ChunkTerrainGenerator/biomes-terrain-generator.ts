// biomes-terrain-generator.ts
//
// Minecraft-style biome terrain. Two independent seeded noise fields drive
// every chunk deterministically:
//
//   - an elevation field picks each chunk's quantized height level (like the
//     hills generator, but with a wider range so mountains tower over the
//     plains and the ocean floor sits below sea level), and
//   - a moisture field splits the land into desert (sand), plains (grass),
//     and forest (grass, studded with trees).
//
// Biomes derived from those fields:
//
//   - ocean:     below sea level; flat water, no blocks
//   - beach:     low-lying land bordering ocean; flat-ish sand
//   - desert:    dry land; sand surfaces
//   - plains:    temperate land; grass with the occasional lone tree
//   - forest:    wet land; grass covered in trees (voxel wood + leaves)
//   - mountains: high land; bare stone
//
// Chunk surfaces are flat tiles or ramps exactly like the hills generator,
// and every vertical gap at a chunk border is sealed — but the sealing faces
// are geological layers: a topsoil band one height level deep (dirt beneath
// grass, sand beneath sand/beach, stone beneath stone) with STONE below it,
// so every cliff shows the stone beneath the dirt.
//
// Trees are emitted as voxel blocks (WOOD_LOG trunks, LEAVES canopies) via
// generateChunkBlocks, entirely within their own chunk so chunk generation
// stays independent and deterministic. The same pass scatters ground
// decorations — non-solid, non-cubic blocks (TALL_GRASS tufts, the flowers
// — FLOWER, ROSE, TULIP, SUNFLOWER, DAISY, BLUEBELL — STONES, and BUSHes,
// some of them BERRY_BUSHes) — across flat land chunks, with a per-biome
// mix: meadows of grass, wildflowers, daisies, tulips and the odd rose or
// sunflower on the plains, sparser undergrowth but more shrubs and bluebells
// in forests, loose stones on beaches, deserts and mountains. Berry bushes are the world's first source of food, so they
// grow wherever bushes do, rarer than the plain kind.

import {
  oppositeTerrainDirection,
  TERRAIN_DIRECTIONS,
  type SurfaceTerrainDefinition,
  type TerrainDefinition,
  type TerrainDirection,
  type TerrainType,
} from "@/Terrain";
import { TERRAIN_HEIGHT_STEP } from "@/Terrain/TerrainGeometry";
import {
  blockCellIndexAtSurface,
  createWorldBlock,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import { blockCellKey, type BlockCellKey } from "@/Blocks/Block";
import type { BlockType } from "@/Blocks/BlockType";
import {
  fractalValueNoise2d,
  hashLatticePoint,
  type INoiseOctave,
} from "./noise";
import type { IChunkTerrainGenerator } from "./IChunkTerrainGenerator";
import generateUniqueTerrainId from "./generateUniqueTerrainId";
import BLANK_EXAMPLE_UUID from "@/blank-example-uuid";
import {
  chunkBorderSegment,
  cliffGapFaceForBorder,
  layeredCliffFacesForGap,
  neighbourChunkCoords,
} from "./chunk-border-helpers";
import { isSpawnPlazaChunk } from "./hills-terrain-generator";

// Note: generator ids must satisfy the base64url terrain generator id schema,
// which (like base64url proper) rejects lengths of 4n+1 — hence "biome_v1"
// (8 chars), not "biome_v1" (9).
export const BIOMES_TERRAIN_GENERATOR_ID = "biome_v1" as const;

/** All water is one level below the lowest land and stays flat */
export const OCEAN_HEIGHT_LEVEL = -1 as const satisfies number;
/** Highest land plateau level the generator will produce */
export const MAX_LAND_HEIGHT_LEVEL = 8 as const satisfies number;
/** Land at or above this level belongs to the mountains biome (bare stone) */
export const MOUNTAINS_MIN_HEIGHT_LEVEL = 5 as const satisfies number;
/** Land at or below this level bordering the ocean becomes sandy beach */
export const BEACH_MAX_HEIGHT_LEVEL = 1 as const satisfies number;

const MIN_RAW_HEIGHT_LEVEL = -2;
const HEIGHT_LEVEL_BAND_COUNT = MAX_LAND_HEIGHT_LEVEL - MIN_RAW_HEIGHT_LEVEL + 1;

// Elevation octaves are measured in chunks: the large octave shapes
// continents and mountain ranges spanning many chunks, the small one adds
// local ledges and cliffs.
const ELEVATION_NOISE_OCTAVES: readonly INoiseOctave[] = [
  { period: 12, amplitude: 0.6 },
  { period: 4, amplitude: 0.4 },
];

// Moisture varies slowly so deserts and forests form coherent regions
// rather than a per-chunk checkerboard.
const MOISTURE_NOISE_OCTAVES: readonly INoiseOctave[] = [
  { period: 14, amplitude: 0.7 },
  { period: 5, amplitude: 0.3 },
];

/** Moisture below this is desert; above DRY_MAX it grows into forest. */
export const DESERT_MAX_MOISTURE = 0.42 as const satisfies number;
export const FOREST_MIN_MOISTURE = 0.58 as const satisfies number;

// Value noise clusters around 0.5; stretching the contrast makes oceans and
// mountain peaks actually appear.
const NOISE_CONTRAST = 2.4;

// Decorrelate the moisture field and the per-chunk tree hashes from the
// elevation field (which uses the seed as-is).
const MOISTURE_SEED_OFFSET = 0x5eed_b10b;
const TREE_SEED_OFFSET = 0x7ee5_eed5;
const DECORATION_SEED_OFFSET = 0x0dec_0a7e;

export const BIOME_IDS = [
  "ocean",
  "beach",
  "desert",
  "plains",
  "forest",
  "mountains",
] as const satisfies readonly string[];

export type BiomeId = (typeof BIOME_IDS)[number];

/** Quantized terrain height level for a chunk (deterministic in the seed) */
export function biomeChunkHeightLevel(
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
    ELEVATION_NOISE_OCTAVES,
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

/** Moisture in [0, 1) for a chunk (deterministic in the seed) */
export function chunkMoisture(
  seed: number,
  chunk_x: number,
  chunk_y: number,
): number {
  return fractalValueNoise2d(
    (seed + MOISTURE_SEED_OFFSET) >>> 0,
    chunk_x,
    chunk_y,
    MOISTURE_NOISE_OCTAVES,
  );
}

/**
 * The biome of a chunk. Pure in (seed, chunk coordinates): both sides of any
 * chunk border agree on each other's biome without generating each other.
 */
export function chunkBiome(
  seed: number,
  chunk_x: number,
  chunk_y: number,
): BiomeId {
  const level = biomeChunkHeightLevel(seed, chunk_x, chunk_y);
  if (level === OCEAN_HEIGHT_LEVEL) {
    return "ocean";
  }
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return "plains";
  }
  if (level >= MOUNTAINS_MIN_HEIGHT_LEVEL) {
    return "mountains";
  }
  if (level <= BEACH_MAX_HEIGHT_LEVEL) {
    const touches_ocean = TERRAIN_DIRECTIONS.some((side): boolean => {
      const [nx, ny] = neighbourChunkCoords(chunk_x, chunk_y, side);
      return biomeChunkHeightLevel(seed, nx, ny) === OCEAN_HEIGHT_LEVEL;
    });
    if (touches_ocean) {
      return "beach";
    }
  }
  const moisture = chunkMoisture(seed, chunk_x, chunk_y);
  if (moisture < DESERT_MAX_MOISTURE) {
    return "desert";
  }
  if (moisture >= FOREST_MIN_MOISTURE) {
    return "forest";
  }
  return "plains";
}

/** The walkable surface material of a biome. */
export function biomeSurfaceTerrainType(biome: BiomeId): TerrainType {
  switch (biome) {
    case "ocean":
      return "OCEAN";
    case "beach":
    case "desert":
      return "SAND";
    case "plains":
    case "forest":
      return "GRASS";
    case "mountains":
      return "STONE";
  }
}

/**
 * The material of the topsoil band a cliff face exposes directly beneath a
 * biome's surface — the "dirt" the stone sits beneath.
 */
export function biomeTopsoilTerrainType(biome: BiomeId): TerrainType {
  switch (biome) {
    case "beach":
    case "desert":
      return "SAND";
    case "mountains":
      return "STONE";
    case "ocean":
    case "plains":
    case "forest":
      return "DIRT";
  }
}

// Surface descriptors carry a placeholder id so they can be evaluated
// geometrically before a real unique id is assigned.
const PLACEHOLDER_TERRAIN_ID = BLANK_EXAMPLE_UUID;

/**
 * The walkable surface (flat or ramp) of a chunk, with a placeholder id.
 * Pure function of the seed and chunk coordinates, so neighbouring chunks
 * can be described without generating them. Ramp logic matches the hills
 * generator: exactly one unambiguous climb of 1-2 levels becomes a ramp;
 * everything else stays flat and is sealed with layered cliff faces.
 */
export function describeBiomeChunkSurface(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): SurfaceTerrainDefinition {
  const level = biomeChunkHeightLevel(seed, chunk_x, chunk_y);
  const biome = chunkBiome(seed, chunk_x, chunk_y);
  const terrain_type = biomeSurfaceTerrainType(biome);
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

  if (biome === "ocean") {
    return { ...base, geometry_type: "flat", terrain_type };
  }

  // The spawn plaza must stay level ground even when bordered by hills
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return { ...base, geometry_type: "flat", terrain_type };
  }

  const neighbourLevels: Record<TerrainDirection, number> = {
    north: biomeChunkHeightLevel(seed, chunk_x, chunk_y - 1),
    south: biomeChunkHeightLevel(seed, chunk_x, chunk_y + 1),
    east: biomeChunkHeightLevel(seed, chunk_x + 1, chunk_y),
    west: biomeChunkHeightLevel(seed, chunk_x - 1, chunk_y),
  };

  const rampDirections = TERRAIN_DIRECTIONS.filter((direction): boolean => {
    const rise = neighbourLevels[direction] - level;
    return (
      (rise === 1 || rise === 2) &&
      neighbourLevels[oppositeTerrainDirection(direction)] <= level
    );
  });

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

interface ITreePlan {
  /** Trunk cell footprint (local-to-world already applied) */
  trunk_x: number;
  trunk_z: number;
  /** Lattice y of the lowest trunk block (the terrain surface level) */
  base_y: number;
  /** Trunk height in blocks */
  trunk_height: number;
}

/** How many trees a chunk gets (0 outside forest/plains, 0 on ramps). */
function treeCountForChunk(
  seed: number,
  chunk_x: number,
  chunk_y: number,
): number {
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return 0;
  }
  const biome = chunkBiome(seed, chunk_x, chunk_y);
  const roll = hashLatticePoint(
    (seed + TREE_SEED_OFFSET) >>> 0,
    chunk_x,
    chunk_y,
  );
  if (biome === "forest") {
    return 1 + Math.floor(roll * 2); // 1-2 trees
  }
  if (biome === "plains") {
    return roll < 0.2 ? 1 : 0; // the occasional lone tree
  }
  return 0;
}

/**
 * Deterministic tree plans for a chunk. Trees only grow on flat chunks
 * (ramps would leave trunks floating off the slope), and trunks stay at
 * least 2 cells from every chunk edge so the 3x3 canopy never crosses into
 * a neighbouring chunk — chunk generation stays independent.
 */
export function planChunkTrees(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): ITreePlan[] {
  const count = treeCountForChunk(seed, chunk_x, chunk_y);
  if (count === 0) {
    return [];
  }
  const surface = describeBiomeChunkSurface(seed, chunk_x, chunk_y, chunk_size);
  if (surface.geometry_type !== "flat") {
    return [];
  }
  const level = biomeChunkHeightLevel(seed, chunk_x, chunk_y);
  const margin = 2;
  const span = chunk_size - margin * 2;
  if (span <= 0) {
    return [];
  }
  const tree_seed = (seed + TREE_SEED_OFFSET) >>> 0;
  const plans: ITreePlan[] = [];
  const taken = new Set<string>();
  for (let i = 0; i < count; i++) {
    // Salt the lattice hash per tree with coordinates far from any real
    // chunk so plans stay decorrelated but deterministic.
    const hx = hashLatticePoint(tree_seed, chunk_x * 31 + i, chunk_y * 17 - i);
    const hz = hashLatticePoint(tree_seed, chunk_y * 13 - i, chunk_x * 29 + i);
    const local_x = margin + Math.floor(hx * span);
    const local_z = margin + Math.floor(hz * span);
    const key = `${local_x},${local_z}`;
    if (taken.has(key)) {
      continue; // two trees rolled the same cell; keep just one
    }
    taken.add(key);
    const hh = hashLatticePoint(tree_seed, chunk_x * 7 + i * 3, chunk_y * 11 + i);
    plans.push({
      trunk_x: chunk_x * chunk_size + local_x,
      trunk_z: chunk_y * chunk_size + local_z,
      // Root the trunk in the lattice cell resting on the chunk's surface
      base_y: blockCellIndexAtSurface(level * TERRAIN_HEIGHT_STEP),
      trunk_height: 3 + Math.floor(hh * 2), // 3-4 blocks tall
    });
  }
  return plans;
}

/** The voxel blocks of one tree: WOOD_LOG trunk + LEAVES canopy and cap. */
export function treeBlocks(plan: ITreePlan): WorldBlockDefinition[] {
  const blocks = new Map<BlockCellKey, WorldBlockDefinition>();
  const put = (block_type: BlockType, cell: BlockCellPosition): void => {
    const key = blockCellKey(cell[0], cell[1], cell[2]);
    if (!blocks.has(key)) {
      blocks.set(key, createWorldBlock(block_type, cell));
    }
  };

  const { trunk_x, trunk_z, base_y, trunk_height } = plan;
  const top_y = base_y + trunk_height - 1;
  for (let y = base_y; y <= top_y; y++) {
    put("WOOD_LOG", [trunk_x, y, trunk_z]);
  }
  // Two 3x3 canopy layers around the trunk top, then a single leaf cap.
  for (let dy = 0; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        put("LEAVES", [trunk_x + dx, top_y + dy, trunk_z + dz]);
      }
    }
  }
  put("LEAVES", [trunk_x, top_y + 2, trunk_z]);
  return [...blocks.values()];
}

/** A block type the generator may scatter on a chunk's surface. */
export type DecorationBlockType = Extract<
  BlockType,
  | "TALL_GRASS"
  | "FLOWER"
  | "STONES"
  | "BUSH"
  | "BERRY_BUSH"
  | "ROSE"
  | "TULIP"
  | "SUNFLOWER"
  | "DAISY"
  | "BLUEBELL"
>;

/** A chunk of a biome rolls none of a decoration. */
const NONE = [0, 0] as const satisfies readonly [number, number];

/** The biomes where nothing grows roll none of anything. */
const BARE_DECORATIONS: Readonly<
  Record<DecorationBlockType, readonly [min: number, max: number]>
> = {
  TALL_GRASS: NONE,
  FLOWER: NONE,
  STONES: NONE,
  BUSH: NONE,
  BERRY_BUSH: NONE,
  ROSE: NONE,
  TULIP: NONE,
  SUNFLOWER: NONE,
  DAISY: NONE,
  BLUEBELL: NONE,
};

/**
 * How many of each decoration a chunk of a biome rolls, as inclusive
 * [min, max] ranges. Exported so the wiki can quote them.
 */
export const BIOME_DECORATION_COUNTS: Record<
  BiomeId,
  Readonly<Record<DecorationBlockType, readonly [min: number, max: number]>>
> = {
  ocean: BARE_DECORATIONS,
  beach: { ...BARE_DECORATIONS, STONES: [0, 2] },
  desert: { ...BARE_DECORATIONS, STONES: [0, 2] },
  plains: {
    ...BARE_DECORATIONS,
    TALL_GRASS: [6, 10],
    FLOWER: [1, 3],
    STONES: [0, 1],
    BUSH: [1, 3],
    BERRY_BUSH: [0, 1],
    ROSE: [0, 1],
    TULIP: [0, 2],
    SUNFLOWER: [0, 1],
    DAISY: [1, 2],
  },
  forest: {
    ...BARE_DECORATIONS,
    TALL_GRASS: [3, 6],
    FLOWER: [0, 2],
    STONES: [0, 2],
    BUSH: [2, 4],
    BERRY_BUSH: [0, 2],
    DAISY: [0, 1],
    BLUEBELL: [1, 3],
  },
  mountains: { ...BARE_DECORATIONS, STONES: [2, 4] },
};

/**
 * The order the kinds roll in — and, since each kind's hashes are salted by
 * its index here, part of a world's seed: the newer flowers are appended so
 * that adding them left every previously generated tuft, stone and bush
 * exactly where it was.
 */
export const DECORATION_ORDER: readonly DecorationBlockType[] = [
  "TALL_GRASS",
  "FLOWER",
  "STONES",
  "BUSH",
  "BERRY_BUSH",
  "ROSE",
  "TULIP",
  "SUNFLOWER",
  "DAISY",
  "BLUEBELL",
];

export interface IDecorationPlan {
  block_type: DecorationBlockType;
  /** Lattice cell resting on the chunk's surface. */
  cell: BlockCellPosition;
}

/**
 * Deterministic ground decoration plans for a chunk: grass tufts, the
 * flowers, stones and bushes scattered over flat land chunks per
 * {@link BIOME_DECORATION_COUNTS}.
 * Like trees they never grow on ramps (a tuft would float off the slope) or
 * on the spawn plaza, and a cell already rooting a tree trunk is skipped.
 * Every cell lies inside the chunk, so generation stays per-chunk
 * independent; two decorations rolling the same cell keep only the first.
 */
export function planChunkDecorations(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): IDecorationPlan[] {
  if (isSpawnPlazaChunk(chunk_x, chunk_y)) {
    return [];
  }
  const biome = chunkBiome(seed, chunk_x, chunk_y);
  const counts = BIOME_DECORATION_COUNTS[biome];
  if (DECORATION_ORDER.every((kind) => counts[kind][1] === 0)) {
    return [];
  }
  const surface = describeBiomeChunkSurface(seed, chunk_x, chunk_y, chunk_size);
  if (surface.geometry_type !== "flat") {
    return [];
  }
  const level = biomeChunkHeightLevel(seed, chunk_x, chunk_y);
  const surface_cell_y = blockCellIndexAtSurface(level * TERRAIN_HEIGHT_STEP);
  const taken = new Set<string>();
  for (const tree of planChunkTrees(seed, chunk_x, chunk_y, chunk_size)) {
    taken.add(`${tree.trunk_x - chunk_x * chunk_size},${tree.trunk_z - chunk_y * chunk_size}`);
  }
  const decoration_seed = (seed + DECORATION_SEED_OFFSET) >>> 0;
  const plans: IDecorationPlan[] = [];
  DECORATION_ORDER.forEach((block_type, kind_index): void => {
    const [min, max] = counts[block_type];
    if (max <= 0) {
      return;
    }
    // Salt every hash with the decoration kind so the kinds are decorrelated
    // from each other and from the tree hashes.
    const salt = (kind_index + 1) * 101;
    const roll = hashLatticePoint(
      decoration_seed,
      chunk_x * 53 + salt,
      chunk_y * 59 - salt,
    );
    const count = min + Math.floor(roll * (max - min + 1));
    for (let i = 0; i < count; i++) {
      const hx = hashLatticePoint(
        decoration_seed,
        chunk_x * 37 + i * 5 + salt,
        chunk_y * 41 - i * 3 + salt,
      );
      const hz = hashLatticePoint(
        decoration_seed,
        chunk_y * 43 - i * 7 - salt,
        chunk_x * 47 + i * 11 - salt,
      );
      const local_x = Math.floor(hx * chunk_size);
      const local_z = Math.floor(hz * chunk_size);
      const key = `${local_x},${local_z}`;
      if (taken.has(key)) {
        continue;
      }
      taken.add(key);
      plans.push({
        block_type,
        cell: [
          chunk_x * chunk_size + local_x,
          surface_cell_y,
          chunk_y * chunk_size + local_z,
        ],
      });
    }
  });
  return plans;
}

export const BiomesTerrainGenerator: IChunkTerrainGenerator = {
  id: BIOMES_TERRAIN_GENERATOR_ID,
  display_name: "Biomes",
  description:
    "Two seeded noise fields shape every chunk: elevation carves oceans, " +
    "beaches and stone mountains while moisture splits the land into desert, " +
    "plains and forest — with voxel trees, meadows of grass and flowers, " +
    "loose stones, and layered cliffs showing the stone beneath the topsoil.",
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

    const biome = chunkBiome(seed, chunk_x, chunk_y);
    const topsoil = biomeTopsoilTerrainType(biome);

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
