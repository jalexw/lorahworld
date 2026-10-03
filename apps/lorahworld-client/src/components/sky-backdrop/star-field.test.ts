import { describe, expect, test } from "bun:test";
import { createSeededRandom } from "@lorahworld/common/Terrain/ChunkTerrainGenerator/seeded-random";
import {
  generateStarField,
  starFieldBackground,
  tileOffset,
  type BackdropStar,
  type StarFieldBackground,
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

describe("starFieldBackground", () => {
  const STARS: readonly BackdropStar[] = [
    { x: 10, y: 20, radius: 1, alpha: 0.5 },
    { x: 55.5, y: 3.25, radius: 1.6, alpha: 1 },
  ];

  /** Split a comma-separated CSS list at its top level (not inside parentheses). */
  function cssList(value: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < value.length; i++) {
      if (value[i] === "(") depth++;
      else if (value[i] === ")") depth--;
      else if (value[i] === "," && depth === 0) {
        parts.push(value.slice(start, i).trim());
        start = i + 1;
      }
    }
    parts.push(value.slice(start).trim());
    return parts;
  }

  test("is one soft radial gradient per star, in the star's colour", () => {
    const { backgroundImage }: StarFieldBackground = starFieldBackground(STARS);
    const images: string[] = cssList(backgroundImage);
    expect(images).toHaveLength(2);
    expect(images[0]).toBe(
      "radial-gradient(circle closest-side, rgba(255, 246, 224, 0.5) 0%, rgba(255, 246, 224, 0) 100%)",
    );
    expect(images[1]).toContain("rgba(255, 246, 224, 1) 0%");
  });

  test("sizes each gradient to its star, so a repaint shades only the star", () => {
    const background: StarFieldBackground = starFieldBackground(STARS);
    expect(cssList(background.backgroundSize)).toEqual(["2px 2px", "3.2px 3.2px"]);
    expect(background.backgroundRepeat).toBe("no-repeat");
  });

  test("places each tile on its star's spot", () => {
    expect(cssList(starFieldBackground(STARS).backgroundPosition)).toEqual([
      `${tileOffset(10, 2)} ${tileOffset(20, 2)}`,
      `${tileOffset(55.5, 3.2)} ${tileOffset(3.25, 3.2)}`,
    ]);
  });

  test("is empty for an empty sky", () => {
    const background: StarFieldBackground = starFieldBackground([]);
    expect(background.backgroundImage).toBe("");
    expect(background.backgroundSize).toBe("");
    expect(background.backgroundPosition).toBe("");
  });
});

describe("tileOffset", () => {
  /** Where a `background-position` of `percent%` + `shift`px puts a tile's centre in a box. */
  function tileCentre(box: number, tile: number, offset: string): number {
    const match = /^calc\(([-\d.]+)% \+ ([-\d.]+)px\)$/.exec(offset);
    if (!match) throw new Error(`Unexpected offset '${offset}'`);
    const [percent, shift] = [Number(match[1]), Number(match[2])];
    return (percent / 100) * (box - tile) + shift + tile / 2;
  }

  test("centres the tile on the percentage of the box, whatever the box size", () => {
    for (const percent of [0, 12.5, 50, 87.25, 100]) {
      for (const box of [390, 1440, 2560]) {
        const offset: string = tileOffset(percent, 3);
        expect(tileCentre(box, 3, offset)).toBeCloseTo((percent / 100) * box, 1);
      }
    }
  });

  test("needs no shift in the middle of the box", () => {
    expect(tileOffset(50, 2)).toBe("calc(50% + 0px)");
  });
});
