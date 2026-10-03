import {
  fractalValueNoise2d,
  type INoiseOctave,
} from "@lorahworld/common/Terrain/ChunkTerrainGenerator/noise";

/** The SVG viewBox the ridges are drawn in (stretched to the backdrop's width). */
export const RIDGE_VIEWBOX_WIDTH = 1000;
export const RIDGE_VIEWBOX_HEIGHT = 300;

export interface HorizonRidgeOptions {
  seed: number;
  /** Lowest the ridge line dips, in viewBox units from the top. */
  baseline: number;
  /** How far above the baseline the peaks rise, in viewBox units. */
  amplitude: number;
  /** Noise octaves along the ridge, periods in viewBox units. */
  octaves: readonly INoiseOctave[];
  /** Points sampled across the width. */
  samples: number;
}

/**
 * A closed SVG path for a line of hills along the bottom of the title
 * screen: the ridge line is the terrain generators' own fractal value noise
 * (`Terrain/ChunkTerrainGenerator/noise.ts`) sampled along one row, filled
 * down to the bottom edge. Deterministic for a seed.
 */
export function buildHorizonRidgePath({
  seed,
  baseline,
  amplitude,
  octaves,
  samples,
}: HorizonRidgeOptions): string {
  const points: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const x: number = (i / samples) * RIDGE_VIEWBOX_WIDTH;
    const height: number = fractalValueNoise2d(seed, x, 0, octaves);
    const y: number = baseline - height * amplitude;
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return (
    `M0,${RIDGE_VIEWBOX_HEIGHT} L${points.join(" L")} ` +
    `L${RIDGE_VIEWBOX_WIDTH},${RIDGE_VIEWBOX_HEIGHT} Z`
  );
}
