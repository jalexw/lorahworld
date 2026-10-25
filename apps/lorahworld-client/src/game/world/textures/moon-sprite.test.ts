import { describe, expect, it } from "bun:test";
import {
  MOON_DISC_SPRITE_PALETTE,
  MOON_DISC_SPRITE_ROWS,
  MOON_DISC_SPRITE_SIZE,
  MOON_GLOW_CENTER_ALPHA,
  MOON_GLOW_SPRITE_SIZE,
  renderMoonDiscSprite,
  renderMoonGlowSprite,
} from "./moon-sprite";
import type { IPixelImage } from "./pixel-textures";

function alphaAt(image: IPixelImage, x: number, y: number): number {
  return image.data[(y * image.width + x) * 4 + 3]!;
}

function brightness(key: string): number {
  const [r, g, b] = MOON_DISC_SPRITE_PALETTE[key]!;
  return r + g + b;
}

describe("moon disc sprite", () => {
  const image = renderMoonDiscSprite();

  it("is a square image of the stated size", () => {
    expect(image.width).toBe(MOON_DISC_SPRITE_SIZE);
    expect(image.height).toBe(MOON_DISC_SPRITE_SIZE);
    expect(MOON_DISC_SPRITE_ROWS).toHaveLength(MOON_DISC_SPRITE_SIZE);
  });

  it("is a solid round disc: exactly the pixels inside its circle are opaque", () => {
    const half: number = MOON_DISC_SPRITE_SIZE / 2;
    for (let y = 0; y < MOON_DISC_SPRITE_SIZE; y++) {
      for (let x = 0; x < MOON_DISC_SPRITE_SIZE; x++) {
        const inside: boolean = Math.hypot(x + 0.5 - half, y + 0.5 - half) < half;
        expect(alphaAt(image, x, y)).toBe(inside ? 255 : 0);
      }
    }
  });

  it("has the darker seas and a bright crater to read as the moon", () => {
    const keys: string = MOON_DISC_SPRITE_ROWS.join("");
    for (const key of ["m", "d", "k", "c", "e"]) {
      expect(keys).toContain(key);
    }
    expect(brightness("d")).toBeLessThan(brightness("m"));
    expect(brightness("m")).toBeLessThan(brightness("c"));
    expect(brightness("c")).toBeLessThan(brightness("k"));
    // The seas lie mostly in the northern (upper) half, like the real moon's
    const seas = (rows: readonly string[]): number =>
      rows.join("").split("").filter((key) => key === "m" || key === "d").length;
    expect(seas(MOON_DISC_SPRITE_ROWS.slice(0, 8))).toBeGreaterThan(
      seas(MOON_DISC_SPRITE_ROWS.slice(8)),
    );
  });
});

describe("moon glow sprite", () => {
  const image = renderMoonGlowSprite();
  const middle: number = MOON_GLOW_SPRITE_SIZE / 2;

  it("fades out stepwise from the middle to nothing at the corners", () => {
    const alphas: number[] = [];
    for (let x = middle; x < MOON_GLOW_SPRITE_SIZE; x++) {
      alphas.push(alphaAt(image, x, middle));
    }
    for (let i = 1; i < alphas.length; i++) {
      expect(alphas[i]!).toBeLessThanOrEqual(alphas[i - 1]!);
    }
    expect(alphas[0]! / 255).toBeCloseTo(MOON_GLOW_CENTER_ALPHA);
    expect(alphaAt(image, 0, 0)).toBe(0);
  });

  it("is round", () => {
    expect(alphaAt(image, middle + 4, middle)).toBe(alphaAt(image, middle - 5, middle));
    expect(alphaAt(image, middle + 4, middle)).toBe(alphaAt(image, middle, middle + 4));
  });
});
