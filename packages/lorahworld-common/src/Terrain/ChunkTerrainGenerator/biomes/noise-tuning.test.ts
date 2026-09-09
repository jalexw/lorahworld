import { describe, it, expect } from "bun:test";
import { hashStringToSeed } from "../noise";
import {
  BIOME_V1_NOISE_TUNING,
  BIOME_V2_NOISE_SCALE,
  BIOME_V2_NOISE_TUNING,
  scaleBiomeNoiseTuning,
  scaleNoiseOctaves,
  type IBiomeNoiseTuning,
} from "./noise-tuning";
import {
  chunkMoisture,
  chunkSeaLevelTemperature,
  chunkSpookiness,
} from "./noise-fields";
import { chunkBiome } from "./climate";
import {
  ELEVATION_NOISE_OCTAVES,
  MOISTURE_NOISE_OCTAVES,
  SPOOKINESS_NOISE_OCTAVES,
  TEMPERATURE_NOISE_OCTAVES,
} from "./constants";

const SEED = hashStringToSeed("example");

/**
 * How fragmented the biome map is over a square window of chunks: the
 * fraction of chunks whose east or south neighbour is a different biome,
 * and the mean size (in chunks) of the 4-connected same-biome regions.
 */
function biomeFragmentation(
  tuning: IBiomeNoiseTuning,
  radius: number,
): { boundary_fraction: number; mean_region_chunks: number } {
  const side = radius * 2 + 1;
  const biomes: string[] = [];
  for (let x = -radius; x <= radius; x++) {
    for (let y = -radius; y <= radius; y++) {
      biomes.push(chunkBiome(SEED, x, y, tuning));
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

describe("biome noise tuning", () => {
  it("scales every octave's period and keeps its amplitude", () => {
    expect(scaleNoiseOctaves(ELEVATION_NOISE_OCTAVES, 3)).toEqual(
      ELEVATION_NOISE_OCTAVES.map(({ period, amplitude }) => ({
        period: period * 3,
        amplitude,
      })),
    );
    expect(scaleNoiseOctaves(ELEVATION_NOISE_OCTAVES, 1)).toEqual([
      ...ELEVATION_NOISE_OCTAVES,
    ]);
  });

  it("biome_v1 is the original octaves and biome_v2 is biome_v1 stretched BIOME_V2_NOISE_SCALE times", () => {
    expect(BIOME_V1_NOISE_TUNING).toEqual({
      elevation: ELEVATION_NOISE_OCTAVES,
      moisture: MOISTURE_NOISE_OCTAVES,
      temperature: TEMPERATURE_NOISE_OCTAVES,
      spookiness: SPOOKINESS_NOISE_OCTAVES,
    });
    expect(BIOME_V2_NOISE_SCALE).toBeGreaterThan(1);
    expect(BIOME_V2_NOISE_TUNING).toEqual(
      scaleBiomeNoiseTuning(BIOME_V1_NOISE_TUNING, BIOME_V2_NOISE_SCALE),
    );
    for (const field of [
      "elevation",
      "moisture",
      "temperature",
      "spookiness",
    ] as const) {
      expect(BIOME_V2_NOISE_TUNING[field]).toHaveLength(
        BIOME_V1_NOISE_TUNING[field].length,
      );
      BIOME_V2_NOISE_TUNING[field].forEach((octave, i) => {
        const original = BIOME_V1_NOISE_TUNING[field][i]!;
        expect(octave.period).toBe(original.period * BIOME_V2_NOISE_SCALE);
        expect(octave.amplitude).toBe(original.amplitude);
      });
    }
  });

  it("reads biome_v2's fields as biome_v1's fields stretched over the map", () => {
    // Scaling every period by k is exactly evaluating the original noise at
    // (x / k, y / k): the same lattice values, spread k times wider.
    const k = BIOME_V2_NOISE_SCALE;
    for (let x = -90; x <= 90; x += 7) {
      for (let y = -90; y <= 90; y += 5) {
        expect(chunkMoisture(SEED, x, y, BIOME_V2_NOISE_TUNING)).toBeCloseTo(
          chunkMoisture(SEED, x / k, y / k, BIOME_V1_NOISE_TUNING),
          9,
        );
        expect(
          chunkSeaLevelTemperature(SEED, x, y, BIOME_V2_NOISE_TUNING),
        ).toBeCloseTo(
          chunkSeaLevelTemperature(SEED, x / k, y / k, BIOME_V1_NOISE_TUNING),
          9,
        );
        expect(chunkSpookiness(SEED, x, y, BIOME_V2_NOISE_TUNING)).toBeCloseTo(
          chunkSpookiness(SEED, x / k, y / k, BIOME_V1_NOISE_TUNING),
          9,
        );
      }
    }
  });

  it("rolls much larger biome regions with biome_v2 than biome_v1", () => {
    const v1 = biomeFragmentation(BIOME_V1_NOISE_TUNING, 100);
    const v2 = biomeFragmentation(BIOME_V2_NOISE_TUNING, 100);
    // biome_v1: two chunks in five sit on a biome border; biome_v2 less than
    // half that, in regions several times the size.
    expect(v1.boundary_fraction).toBeGreaterThan(0.3);
    expect(v2.boundary_fraction).toBeLessThan(v1.boundary_fraction / 2);
    expect(v2.mean_region_chunks).toBeGreaterThan(v1.mean_region_chunks * 3);
  });
});
