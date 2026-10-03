import { describe, expect, test } from "bun:test";
import {
  buildHorizonRidgePath,
  RIDGE_VIEWBOX_HEIGHT,
  RIDGE_VIEWBOX_WIDTH,
  type HorizonRidgeOptions,
} from "./horizon-ridge";

const OPTIONS: HorizonRidgeOptions = {
  seed: 1234,
  baseline: 250,
  amplitude: 120,
  octaves: [
    { period: 200, amplitude: 1 },
    { period: 50, amplitude: 0.3 },
  ],
  samples: 40,
};

/** The ridge line's points, without the corners that close the fill. */
function ridgePoints(path: string): Array<[number, number]> {
  const coordinates: Array<[number, number]> = [
    ...path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g),
  ].map((match): [number, number] => [Number(match[1]), Number(match[2])]);
  return coordinates.slice(1, -1);
}

describe("buildHorizonRidgePath", () => {
  test("is deterministic for a seed and differs between seeds", () => {
    expect(buildHorizonRidgePath(OPTIONS)).toBe(buildHorizonRidgePath(OPTIONS));
    expect(buildHorizonRidgePath({ ...OPTIONS, seed: 99 })).not.toBe(
      buildHorizonRidgePath(OPTIONS),
    );
  });

  test("is a closed shape filled down to the bottom edge, across the full width", () => {
    const path: string = buildHorizonRidgePath(OPTIONS);
    expect(path.startsWith(`M0,${RIDGE_VIEWBOX_HEIGHT} L`)).toBe(true);
    expect(path.endsWith(`L${RIDGE_VIEWBOX_WIDTH},${RIDGE_VIEWBOX_HEIGHT} Z`)).toBe(true);
    const points = ridgePoints(path);
    expect(points).toHaveLength(OPTIONS.samples + 1);
    expect(points[0]?.[0]).toBe(0);
    expect(points.at(-1)?.[0]).toBe(RIDGE_VIEWBOX_WIDTH);
  });

  test("keeps the ridge line between the baseline and the peak height", () => {
    for (const [, y] of ridgePoints(buildHorizonRidgePath(OPTIONS))) {
      expect(y).toBeLessThanOrEqual(OPTIONS.baseline);
      expect(y).toBeGreaterThanOrEqual(OPTIONS.baseline - OPTIONS.amplitude);
    }
  });

  test("actually rolls: the ridge is not flat", () => {
    const heights: number[] = ridgePoints(buildHorizonRidgePath(OPTIONS)).map(
      ([, y]) => y,
    );
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(10);
  });
});
