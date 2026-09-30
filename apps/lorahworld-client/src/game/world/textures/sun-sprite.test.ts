import { describe, expect, it } from "bun:test";
import {
  renderSunDiscSprite,
  renderSunGlowSprite,
  SUN_DISC_SPRITE_ROWS,
  SUN_GLOW_SPRITE_SIZE,
} from "./sun-sprite";
import type { IPixelImage } from "./pixel-textures";

function alphaAt(image: IPixelImage, x: number, y: number): number {
  return image.data[(y * image.width + x) * 4 + 3]!;
}

describe("sun disc sprite", () => {
  it("is a 10×10 image, symmetric left to right and top to bottom", () => {
    const image = renderSunDiscSprite();
    expect(image.width).toBe(10);
    expect(image.height).toBe(10);
    for (const row of SUN_DISC_SPRITE_ROWS) {
      expect(row).toBe([...row].reverse().join(""));
    }
    expect([...SUN_DISC_SPRITE_ROWS].reverse()).toEqual([...SUN_DISC_SPRITE_ROWS]);
  });

  it("is a solid round disc: opaque in the middle, clear in the corners", () => {
    const image = renderSunDiscSprite();
    expect(alphaAt(image, 4, 4)).toBe(255);
    expect(alphaAt(image, 0, 4)).toBe(255);
    expect(alphaAt(image, 0, 0)).toBe(0);
    expect(alphaAt(image, 9, 9)).toBe(0);
    // No half-transparent pixels: the see-through glow is its own sprite
    for (let i = 3; i < image.data.length; i += 4) {
      expect([0, 255]).toContain(image.data[i]!);
    }
  });
});

describe("sun glow sprite", () => {
  const image = renderSunGlowSprite();
  const middle: number = SUN_GLOW_SPRITE_SIZE / 2;

  it("is a square image", () => {
    expect(image.width).toBe(SUN_GLOW_SPRITE_SIZE);
    expect(image.height).toBe(SUN_GLOW_SPRITE_SIZE);
  });

  it("fades out stepwise from the middle to nothing at the corners", () => {
    const alphas: number[] = [];
    for (let x = middle; x < SUN_GLOW_SPRITE_SIZE; x++) {
      alphas.push(alphaAt(image, x, middle));
    }
    for (let i = 1; i < alphas.length; i++) {
      expect(alphas[i]!).toBeLessThanOrEqual(alphas[i - 1]!);
    }
    expect(alphas[0]!).toBeGreaterThan(0);
    expect(alphas[0]!).toBeLessThan(255);
    expect(alphaAt(image, 0, 0)).toBe(0);
    expect(alphaAt(image, SUN_GLOW_SPRITE_SIZE - 1, SUN_GLOW_SPRITE_SIZE - 1)).toBe(0);
  });

  it("is round: the same at the same distance in every direction", () => {
    expect(alphaAt(image, middle + 4, middle)).toBe(alphaAt(image, middle - 5, middle));
    expect(alphaAt(image, middle, middle + 4)).toBe(alphaAt(image, middle, middle - 5));
    expect(alphaAt(image, middle + 4, middle)).toBe(alphaAt(image, middle, middle + 4));
  });
});
