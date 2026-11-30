import { describe, expect, it } from "bun:test";
// The registry first: it settles the generators' import order
import { resolveTerrainGenerator } from "../../registry";
import {
  heightfieldCellGround,
  heightfieldCellSurface,
  heightfieldCellWaterFrozen,
} from "@/Terrain/heightfield";
import type { TerrainType } from "@/Terrain";
import MockServerConfig from "@/tests/MockServerConfig";
import { isSpawnPlazaChunk, SPAWN_PLAZA_CHUNK_RADIUS } from "../../hills-terrain-generator";
import { hashStringToSeed } from "../../noise";
import {
  BIOME_BLEND_JITTER,
  BIOME_BLEND_WARP_OCTAVES,
  ICE_FLOE_JITTER,
  ICE_FLOE_WARP_OCTAVES,
  SMOOTH_BIOMES_TERRAIN_GENERATOR_ID,
  describeSmoothBiomeChunkTile,
  isSmoothBiomeWaterFrozen,
  smoothBiomeColumnFrozen,
  smoothBiomeColumnSurface,
  smoothBiomeSurfaceType,
  smoothChunkBiome,
  villagesAround,
} from ".";

const CHUNK_SIZE = MockServerConfig.chunk_size;
const SEEDS: readonly number[] = ["blend-a", "blend-b", "blend-c"].map(hashStringToSeed);
const RADIUS = 18;

const reach = (octaves: readonly { amplitude: number }[], jitter: number): number =>
  octaves.reduce((total, octave) => total + octave.amplitude, 0) + jitter;
const SURFACE_REACH = reach(BIOME_BLEND_WARP_OCTAVES, BIOME_BLEND_JITTER);
const ICE_REACH = reach(ICE_FLOE_WARP_OCTAVES, ICE_FLOE_JITTER);

const chunkSurface = (seed: number, x: number, y: number): TerrainType =>
  smoothBiomeSurfaceType(smoothChunkBiome(seed, x, y, CHUNK_SIZE));

/** How far block column (cell_x, cell_z) lies from chunk (chunk_x, chunk_y)'s footprint (0 inside it). */
function distanceToChunk(cell_x: number, cell_z: number, chunk_x: number, chunk_y: number): number {
  const gap = (cell: number, chunk: number): number =>
    Math.max(chunk * CHUNK_SIZE - (cell + 0.5), cell + 0.5 - (chunk + 1) * CHUNK_SIZE, 0);
  return Math.max(gap(cell_x, chunk_x), gap(cell_z, chunk_y));
}

/**
 * Every chunk of the test seeds' worlds out to RADIUS — but those a village
 * reaches into or near, whose square and roads lay their own surfaces over
 * the blend (see `village-surfaces.ts`).
 */
function forEachChunk(visit: (seed: number, x: number, y: number) => void): void {
  for (const seed of SEEDS) {
    for (let x = -RADIUS; x <= RADIUS; x++) {
      for (let y = -RADIUS; y <= RADIUS; y++) {
        if (villagesAround(seed, x, y, CHUNK_SIZE).length === 0) {
          visit(seed, x, y);
        }
      }
    }
  }
}

describe("biome_v2's soft biome borders", () => {
  it("is the default generator's tiles that carry them", () => {
    expect(resolveTerrainGenerator(SMOOTH_BIOMES_TERRAIN_GENERATOR_ID)?.id).toBe(SMOOTH_BIOMES_TERRAIN_GENERATOR_ID);
  });

  it("grows only a nearby chunk's surface on any column, and never inside the spawn plaza", () => {
    let patched = 0;
    forEachChunk((seed, x, y) => {
      const tile = describeSmoothBiomeChunkTile(seed, x, y, CHUNK_SIZE);
      if (isSpawnPlazaChunk(x, y)) {
        expect(tile.surface_patches).toBeUndefined();
      }
      for (const patch of tile.surface_patches ?? []) {
        expect(patch.terrain_type).not.toBe(tile.terrain_type);
        for (const cell of patch.cells) {
          patched++;
          const cell_x = x * CHUNK_SIZE + (cell % CHUNK_SIZE);
          const cell_z = y * CHUNK_SIZE + Math.floor(cell / CHUNK_SIZE);
          // Some neighbour within the warp's reach grows this surface
          let near = false;
          for (let dy = -1; dy <= 1 && !near; dy++) {
            for (let dx = -1; dx <= 1 && !near; dx++) {
              near =
                chunkSurface(seed, x + dx, y + dy) === patch.terrain_type &&
                distanceToChunk(cell_x, cell_z, x + dx, y + dy) <= SURFACE_REACH;
            }
          }
          expect(near).toBe(true);
          expect(smoothBiomeColumnSurface(seed, cell_x, cell_z, CHUNK_SIZE)).toBe(patch.terrain_type);
        }
      }
    });
    expect(patched).toBeGreaterThan(1000);
  });

  it("leaves a chunk whose whole neighbourhood grows one surface as it is", () => {
    let interior = 0;
    forEachChunk((seed, x, y) => {
      const own = chunkSurface(seed, x, y);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (chunkSurface(seed, x + dx, y + dy) !== own) {
            return;
          }
        }
      }
      interior++;
      expect(describeSmoothBiomeChunkTile(seed, x, y, CHUNK_SIZE).surface_patches).toBeUndefined();
    });
    expect(interior).toBeGreaterThan(100);
  });

  it("mixes the two sides of every border, most near it and fewer further in", () => {
    // Share of columns d blocks from an east-west border growing the other side's
    // surface, out to the middle of the chunk (beyond it the far border's own)
    const taken: number[] = new Array<number>(Math.floor(CHUNK_SIZE / 2)).fill(0);
    let rows = 0;
    forEachChunk((seed, x, y) => {
      const west = chunkSurface(seed, x, y);
      const east = chunkSurface(seed, x + 1, y);
      if (west === east || Math.max(Math.abs(x), Math.abs(y)) <= SPAWN_PLAZA_CHUNK_RADIUS + 1) {
        return;
      }
      const west_tile = describeSmoothBiomeChunkTile(seed, x, y, CHUNK_SIZE);
      const east_tile = describeSmoothBiomeChunkTile(seed, x + 1, y, CHUNK_SIZE);
      let mixed = false;
      for (let j = 0; j < CHUNK_SIZE; j++) {
        rows += 2;
        for (let d = 0; d < taken.length; d++) {
          const across =
            Number(heightfieldCellSurface(west_tile, CHUNK_SIZE - 1 - d, j) === east) +
            Number(heightfieldCellSurface(east_tile, d, j) === west);
          taken[d]! += across;
          mixed ||= across > 0;
        }
      }
      expect(mixed).toBe(true);
    });
    const shares = taken.map((count) => count / rows);
    expect(shares[0]!).toBeGreaterThan(0.3);
    expect(shares[0]!).toBeLessThan(0.5);
    for (let d = 1; d < shares.length; d++) {
      expect(shares[d]!).toBeLessThan(shares[d - 1]!);
    }
    expect(shares[2]!).toBeGreaterThan(0.15);
    expect(shares[shares.length - 1]!).toBeLessThan(0.12);
  });

  it("breaks the ice up where frozen and open water meet: floes off its edge, leads into it", () => {
    let floes = 0;
    let leads = 0;
    forEachChunk((seed, x, y) => {
      const tile = describeSmoothBiomeChunkTile(seed, x, y, CHUNK_SIZE);
      const own = isSmoothBiomeWaterFrozen(seed, x, y, CHUNK_SIZE);
      expect(tile.water?.frozen).toBe(own);
      for (const cell of tile.water?.frozen_exceptions ?? []) {
        const i = cell % CHUNK_SIZE;
        const j = Math.floor(cell / CHUNK_SIZE);
        // Only over water, and only where the other kind of water is near
        expect(heightfieldCellGround(tile, i, j).min).toBeLessThan(tile.water!.level);
        expect(heightfieldCellWaterFrozen(tile, i, j)).toBe(!own);
        const cell_x = x * CHUNK_SIZE + i;
        const cell_z = y * CHUNK_SIZE + j;
        expect(smoothBiomeColumnFrozen(seed, cell_x, cell_z, CHUNK_SIZE)).toBe(!own);
        let near = false;
        for (let dy = -1; dy <= 1 && !near; dy++) {
          for (let dx = -1; dx <= 1 && !near; dx++) {
            near =
              isSmoothBiomeWaterFrozen(seed, x + dx, y + dy, CHUNK_SIZE) !== own &&
              distanceToChunk(cell_x, cell_z, x + dx, y + dy) <= ICE_REACH;
          }
        }
        expect(near).toBe(true);
        if (own) {
          leads++;
        } else {
          floes++;
        }
      }
    });
    expect(floes).toBeGreaterThan(100);
    expect(leads).toBeGreaterThan(100);
  });

  it("is deterministic in the seed", () => {
    const seed = SEEDS[0]!;
    for (let x = -4; x <= 4; x++) {
      const tile = describeSmoothBiomeChunkTile(seed, x, 7, CHUNK_SIZE);
      for (let j = 0; j < CHUNK_SIZE; j++) {
        for (let i = 0; i < CHUNK_SIZE; i++) {
          expect(heightfieldCellSurface(tile, i, j)).toBe(
            smoothBiomeColumnSurface(seed, x * CHUNK_SIZE + i, 7 * CHUNK_SIZE + j, CHUNK_SIZE),
          );
        }
      }
    }
  });
});
