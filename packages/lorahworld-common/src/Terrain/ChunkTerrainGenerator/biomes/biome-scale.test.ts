import { describe, it, expect } from "bun:test";
// Imported through the ChunkTerrainGenerator barrel so the generator
// registry loads before the generator modules (which import the @/Terrain
// barrel that re-exports the registry) when this file runs on its own.
import {
  BIOME_NOISE_SCALE,
  chunkBiome,
  ELEVATION_NOISE_OCTAVES,
  hashStringToSeed,
  MOISTURE_NOISE_OCTAVES,
  SPOOKINESS_NOISE_OCTAVES,
  TEMPERATURE_NOISE_OCTAVES,
} from "@/Terrain/ChunkTerrainGenerator";

const SEED = hashStringToSeed("example");

/**
 * How fragmented the biome map is over a square window of chunks: the
 * fraction of chunks whose east or south neighbour is a different biome,
 * and the mean size (in chunks) of the 4-connected same-biome regions.
 */
function biomeFragmentation(radius: number): {
  boundary_fraction: number;
  mean_region_chunks: number;
} {
  const side = radius * 2 + 1;
  const biomes: string[] = [];
  for (let x = -radius; x <= radius; x++) {
    for (let y = -radius; y <= radius; y++) {
      biomes.push(chunkBiome(SEED, x, y));
    }
  }
  const at = (ix: number, iy: number): string => biomes[ix * side + iy]!;
  // Union-find over same-biome neighbours
  const parent = biomes.map((_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]!]!;
      i = parent[i]!;
    }
    return i;
  };
  let boundary = 0;
  for (let ix = 0; ix < side; ix++) {
    for (let iy = 0; iy < side; iy++) {
      let on_boundary = false;
      for (const [nx, ny] of [
        [ix + 1, iy],
        [ix, iy + 1],
      ] as const) {
        if (nx >= side || ny >= side) continue;
        if (at(nx, ny) === at(ix, iy)) {
          parent[find(ix * side + iy)] = find(nx * side + ny);
        } else {
          on_boundary = true;
        }
      }
      if (on_boundary) boundary++;
    }
  }
  const roots = new Set<number>();
  for (let i = 0; i < biomes.length; i++) roots.add(find(i));
  return {
    boundary_fraction: boundary / biomes.length,
    mean_region_chunks: biomes.length / roots.size,
  };
}

describe("biome scale", () => {
  it("stretches every noise field by the same scale", () => {
    expect(BIOME_NOISE_SCALE).toBeGreaterThanOrEqual(3);
    for (const octaves of [
      ELEVATION_NOISE_OCTAVES,
      MOISTURE_NOISE_OCTAVES,
      TEMPERATURE_NOISE_OCTAVES,
      SPOOKINESS_NOISE_OCTAVES,
    ]) {
      for (const octave of octaves) {
        expect(octave.period % BIOME_NOISE_SCALE).toBe(0);
      }
    }
  });

  it("rolls biomes as regions, not a patchwork", () => {
    // At the original scale (every period a third of what it is now) two
    // chunks in five sat on a biome border and a region averaged about 13
    // chunks. Keep the world well clear of that.
    const { boundary_fraction, mean_region_chunks } = biomeFragmentation(100);
    expect(boundary_fraction).toBeLessThan(0.25);
    expect(mean_region_chunks).toBeGreaterThan(40);
  });
});
