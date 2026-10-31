// biome-blend.ts
//
// Soft borders between biome_v2's biomes. A chunk's biome is chosen per
// chunk, so left to itself every border would be a straight line along
// the chunk lattice: grass meeting snow, a sandy beach meeting a frozen
// sea, all at once. Instead each block column takes its surface — and its
// water's ice — from the chunk a warped copy of its position lands in.
// Smooth noise on axes turned off the lattice wiggles the border a few
// blocks either way, its finer octave breaks it into tongues and islands,
// and a per-column jitter speckles its very edge, so the two biomes
// interleave over a few blocks. The ice has its own, wilder warp, so a
// frozen sea breaks up into floes drifting off its edge and open leads
// cutting into it. Pure in the seed and the column: both sides of a border
// agree without generating each other.

import type { HeightfieldSurfacePatch, TerrainType } from "@/Terrain";
import { hashLatticePoint, valueNoise2d, type INoiseOctave } from "../../noise";
import { isSpawnPlazaChunk } from "../../hills-terrain-generator";
import { isSmoothBiomeWaterFrozen, smoothBiomeSurfaceType, smoothChunkBiome } from "./biome";
import {
  BIOME_BLEND_JITTER,
  BIOME_BLEND_SEED_OFFSET,
  BIOME_BLEND_WARP_OCTAVES,
  ICE_FLOE_JITTER,
  ICE_FLOE_SEED_OFFSET,
  ICE_FLOE_WARP_OCTAVES,
} from "./constants";

interface IBlendWarp {
  seed_offset: number;
  octaves: readonly INoiseOctave[];
  jitter: number;
}

const SURFACE_WARP: IBlendWarp = {
  seed_offset: BIOME_BLEND_SEED_OFFSET,
  octaves: BIOME_BLEND_WARP_OCTAVES,
  jitter: BIOME_BLEND_JITTER,
};

const ICE_WARP: IBlendWarp = {
  seed_offset: ICE_FLOE_SEED_OFFSET,
  octaves: ICE_FLOE_WARP_OCTAVES,
  jitter: ICE_FLOE_JITTER,
};

/** The turn the warp's noise is laid on, (cos, sin) of a 7-24-25 triangle — off the chunk lattice. */
const WARP_TURN: readonly [number, number] = [24 / 25, 7 / 25];

/** Seed salts of the warp's two components and of its jitter's. */
const WARP_X_SALT = 1;
const WARP_Z_SALT = 2;
const JITTER_X_SALT = 3;
const JITTER_Z_SALT = 4;

/** Noise in [0, 1) as an offset of up to `amplitude` blocks either way. */
function centred(noise: number, amplitude: number): number {
  return (noise * 2 - 1) * amplitude;
}

/** One component of a warp at turned point (u, v): each octave's offset, summed. */
function warpComponent(seed: number, u: number, v: number, octaves: readonly INoiseOctave[]): number {
  let offset = 0;
  for (let i = 0; i < octaves.length; i++) {
    const octave = octaves[i]!;
    offset += centred(valueNoise2d((seed + i * 0x9e37_79b9) >>> 0, u, v, octave.period), octave.amplitude);
  }
  return offset;
}

/** The chunk step (-1..1) along one axis from a column's own chunk to where its warped coordinate lands. */
function neighbourStep(warped: number, own_chunk: number, chunk_size: number): number {
  return Math.min(Math.max(Math.floor(warped / chunk_size) - own_chunk, -1), 1);
}

/**
 * Which chunk of its own chunk's 3 × 3 neighbourhood block column (cell_x,
 * cell_z) takes after under a warp — the one its warped centre lands in —
 * as that neighbour's index (dy + 1) × 3 + (dx + 1).
 */
function blendSource(
  seed: number,
  cell_x: number,
  cell_z: number,
  chunk_size: number,
  warp: IBlendWarp,
): number {
  const x = cell_x + 0.5;
  const z = cell_z + 0.5;
  const u = x * WARP_TURN[0] - z * WARP_TURN[1];
  const v = x * WARP_TURN[1] + z * WARP_TURN[0];
  const salted = (salt: number): number => (seed + warp.seed_offset + salt * 0x9e37_79b9) >>> 0;
  const dx =
    warpComponent(salted(WARP_X_SALT), u, v, warp.octaves) +
    centred(hashLatticePoint(salted(JITTER_X_SALT), cell_x, cell_z), warp.jitter);
  const dz =
    warpComponent(salted(WARP_Z_SALT), u, v, warp.octaves) +
    centred(hashLatticePoint(salted(JITTER_Z_SALT), cell_x, cell_z), warp.jitter);
  const step_x = neighbourStep(x + dx, Math.floor(cell_x / chunk_size), chunk_size);
  const step_y = neighbourStep(z + dz, Math.floor(cell_z / chunk_size), chunk_size);
  return (step_y + 1) * 3 + step_x + 1;
}

/** The neighbourhood index of a chunk's own entry. */
const OWN = 4;

/** `read` of every chunk of (chunk_x, chunk_y)'s 3 × 3 neighbourhood, by `blendSource` index. */
function neighbourhood<T>(chunk_x: number, chunk_y: number, read: (x: number, y: number) => T): T[] {
  const values: T[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      values.push(read(chunk_x + dx, chunk_y + dy));
    }
  }
  return values;
}

function surfacesAround(seed: number, chunk_x: number, chunk_y: number, chunk_size: number): TerrainType[] {
  return neighbourhood(chunk_x, chunk_y, (x, y) => smoothBiomeSurfaceType(smoothChunkBiome(seed, x, y, chunk_size)));
}

function frozenAround(seed: number, chunk_x: number, chunk_y: number, chunk_size: number): boolean[] {
  return neighbourhood(chunk_x, chunk_y, (x, y) => isSmoothBiomeWaterFrozen(seed, x, y, chunk_size));
}

/**
 * The surface block column (cell_x, cell_z) grows: its chunk's biome's,
 * or near a border perhaps a neighbour's. The spawn plaza stays its own
 * grass whatever borders it (though the grass may straggle out of it).
 */
export function smoothBiomeColumnSurface(
  seed: number,
  cell_x: number,
  cell_z: number,
  chunk_size: number,
): TerrainType {
  const chunk_x = Math.floor(cell_x / chunk_size);
  const chunk_y = Math.floor(cell_z / chunk_size);
  const source = isSpawnPlazaChunk(chunk_x, chunk_y)
    ? OWN
    : blendSource(seed, cell_x, cell_z, chunk_size, SURFACE_WARP);
  return surfacesAround(seed, chunk_x, chunk_y, chunk_size)[source]!;
}

/** Whether the water over block column (cell_x, cell_z) is frozen: its chunk's, or near a border perhaps a neighbour's. */
export function smoothBiomeColumnFrozen(
  seed: number,
  cell_x: number,
  cell_z: number,
  chunk_size: number,
): boolean {
  const chunk_x = Math.floor(cell_x / chunk_size);
  const chunk_y = Math.floor(cell_z / chunk_size);
  const source = blendSource(seed, cell_x, cell_z, chunk_size, ICE_WARP);
  return frozenAround(seed, chunk_x, chunk_y, chunk_size)[source]!;
}

/** What of a chunk's tile differs column by column from the chunk as a whole. */
export interface ISmoothBiomeColumnMix {
  /** Columns growing a neighbour's surface (absent when there are none). */
  surface_patches?: HeightfieldSurfacePatch[];
  /** Columns whose water is the other way from the chunk's own (absent when there are none). */
  frozen_exceptions?: number[];
}

/**
 * The surface patches and the ice exceptions of a chunk's tile, by column
 * index j × chunk_size + i. A chunk deep inside its biome (its whole
 * neighbourhood alike) has neither; ice exceptions are only listed for the
 * columns `isWet` says hold water.
 */
export function smoothBiomeColumnMix(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  isWet: (i: number, j: number) => boolean = () => true,
): ISmoothBiomeColumnMix {
  const mix: ISmoothBiomeColumnMix = {};
  const origin_x = chunk_x * chunk_size;
  const origin_z = chunk_y * chunk_size;

  const surfaces = surfacesAround(seed, chunk_x, chunk_y, chunk_size);
  if (!isSpawnPlazaChunk(chunk_x, chunk_y) && surfaces.some((surface) => surface !== surfaces[OWN])) {
    const patches = new Map<TerrainType, number[]>();
    for (let j = 0; j < chunk_size; j++) {
      for (let i = 0; i < chunk_size; i++) {
        const surface = surfaces[blendSource(seed, origin_x + i, origin_z + j, chunk_size, SURFACE_WARP)]!;
        if (surface !== surfaces[OWN]) {
          let cells = patches.get(surface);
          if (!cells) {
            cells = [];
            patches.set(surface, cells);
          }
          cells.push(j * chunk_size + i);
        }
      }
    }
    if (patches.size > 0) {
      mix.surface_patches = [...patches].map(([terrain_type, cells]) => ({ terrain_type, cells }));
    }
  }

  const frozen = frozenAround(seed, chunk_x, chunk_y, chunk_size);
  if (frozen.some((value) => value !== frozen[OWN])) {
    const exceptions: number[] = [];
    for (let j = 0; j < chunk_size; j++) {
      for (let i = 0; i < chunk_size; i++) {
        if (!isWet(i, j)) {
          continue;
        }
        const source = blendSource(seed, origin_x + i, origin_z + j, chunk_size, ICE_WARP);
        if (frozen[source] !== frozen[OWN]) {
          exceptions.push(j * chunk_size + i);
        }
      }
    }
    if (exceptions.length > 0) {
      mix.frozen_exceptions = exceptions;
    }
  }
  return mix;
}
