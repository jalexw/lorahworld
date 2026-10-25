import { describe, expect, it } from "bun:test";
import type { IPixelImage } from "./pixel-textures";
import {
  renderButterflyWingSprite,
  renderDustMoteSprite,
  renderEmberSprite,
  renderFallingFoliageAtlas,
  renderFireflyGlowSprite,
  renderSmokePuffSprite,
  FIREFLY_GLOW_SPRITE_SIZE,
  SMOKE_PUFF_SPRITE_SIZE,
} from "./life-sprites";

function alphaAt(image: IPixelImage, x: number, y: number): number {
  return image.data[(y * image.width + x) * 4 + 3]!;
}

function greyAt(image: IPixelImage, x: number, y: number): number {
  return image.data[(y * image.width + x) * 4]!;
}

describe("glow sprites", () => {
  it("draw the firefly's glow brightest in the middle, clear in the corners", () => {
    const image = renderFireflyGlowSprite();
    const size: number = FIREFLY_GLOW_SPRITE_SIZE;
    expect(image.width).toBe(size);
    expect(image.height).toBe(size);
    const middle: number = size / 2;
    expect(alphaAt(image, middle, middle)).toBe(255);
    expect(alphaAt(image, 0, 0)).toBe(0);
    // Never brighter further out along a row
    for (let x = middle + 1; x < size; x++) {
      expect(alphaAt(image, x, middle)).toBeLessThanOrEqual(alphaAt(image, x - 1, middle));
    }
  });

  it("are white, so each point's colour tints them", () => {
    for (const image of [renderFireflyGlowSprite(), renderEmberSprite(), renderDustMoteSprite()]) {
      for (let i = 0; i < image.data.length; i += 4) {
        if (image.data[i + 3]! > 0) {
          expect([image.data[i], image.data[i + 1], image.data[i + 2]]).toEqual([255, 255, 255]);
        }
      }
    }
  });

  it("draw the ember and the dust mote as tiny round specks", () => {
    for (const image of [renderEmberSprite(), renderDustMoteSprite()]) {
      expect(image.width).toBe(4);
      expect(image.height).toBe(4);
      expect(alphaAt(image, 0, 0)).toBe(0);
      expect(alphaAt(image, 1, 1)).toBeGreaterThan(alphaAt(image, 1, 0));
    }
  });
});

describe("smoke puff sprite", () => {
  const image = renderSmokePuffSprite();

  it("is a square cloud, denser in the middle than at its rim, clear in the corners", () => {
    expect(image.width).toBe(SMOKE_PUFF_SPRITE_SIZE);
    expect(image.height).toBe(SMOKE_PUFF_SPRITE_SIZE);
    expect(alphaAt(image, 8, 9)).toBeGreaterThan(alphaAt(image, 8, 14));
    expect(alphaAt(image, 0, 0)).toBe(0);
    expect(alphaAt(image, 15, 15)).toBe(0);
    // Smoke, never solid
    for (let i = 3; i < image.data.length; i += 4) {
      expect(image.data[i]!).toBeLessThan(255);
    }
  });

  it("is lit from above: paler on top than underneath", () => {
    expect(greyAt(image, 8, 3)).toBeGreaterThan(greyAt(image, 8, 14));
  });
});

describe("butterfly wing sprite", () => {
  const image = renderButterflyWingSprite();

  it("is 16×16 with the dark body down its hinge edge", () => {
    expect(image.width).toBe(16);
    expect(image.height).toBe(16);
    for (let y = 0; y < 16; y++) {
      expect(alphaAt(image, 0, y)).toBe(255);
      expect(greyAt(image, 0, y)).toBeLessThan(80);
    }
  });

  it("has a pale fill to tint and a cut-out outline (no half-transparent pixels)", () => {
    expect(greyAt(image, 4, 4)).toBeGreaterThan(220);
    expect(alphaAt(image, 15, 15)).toBe(0);
    for (let i = 3; i < image.data.length; i += 4) {
      expect([0, 255]).toContain(image.data[i]!);
    }
  });
});

describe("falling foliage atlas", () => {
  const image = renderFallingFoliageAtlas();

  it("holds the leaf and the petal side by side, 8×8 each", () => {
    expect(image.width).toBe(16);
    expect(image.height).toBe(8);
    let leaf = 0;
    let petal = 0;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 16; x++) {
        if (alphaAt(image, x, y) === 255) {
          if (x < 8) leaf++;
          else petal++;
        }
      }
    }
    expect(leaf).toBeGreaterThan(12);
    expect(petal).toBeGreaterThan(12);
  });

  it("is pale, so each leaf's colour tints it", () => {
    expect(greyAt(image, 4, 1)).toBeGreaterThan(200);
    expect(greyAt(image, 12, 4)).toBeGreaterThan(200);
  });
});
