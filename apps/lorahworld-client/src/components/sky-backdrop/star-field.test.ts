import { describe, expect, test } from "bun:test";
import { createSeededRandom } from "@lorahworld/common/Terrain/ChunkTerrainGenerator/seeded-random";
import {
  generateStarField,
  starFieldBackgroundImage,
  type BackdropStar,
} from "./star-field";

describe("generateStarField", () => {
  test("is the same sky for the same seed, so server and client renders agree", () => {
    const a = generateStarField({ count: 30, horizon: 70, random: createSeededRandom(7) });
    const b = generateStarField({ count: 30, horizon: 70, random: createSeededRandom(7) });
    expect(a).toEqual(b);
    const c = generateStarField({ count: 30, horizon: 70, random: createSeededRandom(8) });
    expect(c).not.toEqual(a);
  });

  test("places every star on the backdrop, above the horizon, visibly lit", () => {
    const stars: BackdropStar[] = generateStarField({
      count: 200,
      horizon: 60,
      random: createSeededRandom(42),
    });
    expect(stars).toHaveLength(200);
    for (const star of stars) {
      expect(star.x).toBeGreaterThanOrEqual(0);
      expect(star.x).toBeLessThanOrEqual(100);
      expect(star.y).toBeGreaterThanOrEqual(0);
      expect(star.y).toBeLessThanOrEqual(60);
      expect(star.radius).toBeGreaterThan(0);
      expect(star.alpha).toBeGreaterThan(0);
      expect(star.alpha).toBeLessThanOrEqual(1);
    }
  });

  test("crowds the stars toward the zenith", () => {
    const stars: BackdropStar[] = generateStarField({
      count: 400,
      horizon: 100,
      random: createSeededRandom(3),
    });
    const upperHalf: number = stars.filter((star) => star.y < 50).length;
    expect(upperHalf).toBeGreaterThan(stars.length / 2);
  });

  test("handles the extremes of the random stream", () => {
    const [low] = generateStarField({ count: 1, horizon: 70, random: () => 0 });
    expect(low).toEqual({ x: 0, y: 0, radius: 0.6, alpha: 0.62 });
    const [high] = generateStarField({ count: 1, horizon: 70, random: () => 0.999999 });
    expect(high?.y).toBeLessThanOrEqual(70);
    expect(high?.alpha).toBeCloseTo(1, 2);
  });
});

describe("starFieldBackgroundImage", () => {
  test("is one soft radial gradient per star, at the star's position", () => {
    const image: string = starFieldBackgroundImage([
      { x: 10, y: 20, radius: 1, alpha: 0.5 },
      { x: 55.5, y: 3.25, radius: 1.6, alpha: 1 },
    ]);
    expect(image.match(/radial-gradient\(/g)).toHaveLength(2);
    expect(image).toContain("circle 1px at 10% 20%");
    expect(image).toContain("rgba(255, 246, 224, 0.5) 0%");
    expect(image).toContain("circle 1.6px at 55.5% 3.25%");
  });

  test("is empty for an empty sky", () => {
    expect(starFieldBackgroundImage([])).toBe("");
  });
});
