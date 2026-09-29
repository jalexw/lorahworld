import { describe, expect, it } from "bun:test";
import { FLOWER_BLOCK_TYPES } from "@lorahworld/common/Blocks";
import {
  DANDELION_VARIANTS,
  FLOWER_SPRITES,
  FLOWER_VARIANTS,
  LILY_VARIANTS,
  ORCHID_VARIANTS,
  TULIP_VARIANTS,
  getFlowerBlockVariantCount,
  renderFlowerBlockSprite,
  renderFlowerSprite,
  renderTulipSprite,
  type IFlowerSpriteDefinition,
} from "./flower-sprites";
import { BLOCK_SPRITE_TEXTURE_SIZE, type IPixelImage } from "./pixel-textures";

function pixelAt(image: IPixelImage, x: number, y: number): number[] {
  const offset = (y * image.width + x) * 4;
  return Array.from(image.data.subarray(offset, offset + 4));
}

function countOpaque(image: IPixelImage): number {
  let opaque = 0;
  for (let i = 3; i < image.data.length; i += 4) {
    if (image.data[i] === 255) opaque++;
  }
  return opaque;
}

/** Whether a pixel is one of the stem/leaf greens every flower shares. */
function isGreen(rgba: number[]): boolean {
  return rgba[3] === 255 && rgba[1]! > rgba[0]! && rgba[1]! > rgba[2]!;
}

describe("flower sprites", () => {
  it("has a sprite definition with at least one look for every flower block type", () => {
    for (const block_type of FLOWER_BLOCK_TYPES) {
      const definition: IFlowerSpriteDefinition = FLOWER_SPRITES[block_type];
      expect(definition.variants.length).toBeGreaterThanOrEqual(1);
      expect(getFlowerBlockVariantCount(block_type)).toBe(definition.variants.length);
    }
    expect(getFlowerBlockVariantCount("FLOWER")).toBe(FLOWER_VARIANTS.length);
    expect(getFlowerBlockVariantCount("TULIP")).toBe(TULIP_VARIANTS.length);
  });

  it("draws every look one block face in size, sky in the corners, a plant in the middle", () => {
    for (const block_type of FLOWER_BLOCK_TYPES) {
      for (let variant = 0; variant < getFlowerBlockVariantCount(block_type); variant++) {
        const sprite = renderFlowerBlockSprite(block_type, variant);
        expect(sprite.width).toBe(BLOCK_SPRITE_TEXTURE_SIZE);
        expect(sprite.height).toBe(BLOCK_SPRITE_TEXTURE_SIZE);
        expect(pixelAt(sprite, 0, 0)[3]).toBe(0);
        expect(pixelAt(sprite, 15, 0)[3]).toBe(0);
        expect(pixelAt(sprite, 0, 15)[3]).toBe(0);
        expect(pixelAt(sprite, 15, 15)[3]).toBe(0);
        const opaque = countOpaque(sprite);
        expect(opaque).toBeGreaterThan(20);
        expect(opaque).toBeLessThan(200);
        // Rooted: some green stem or leaf pixel sits in the bottom third
        let rooted = false;
        for (let y = 11; y < 16 && !rooted; y++) {
          for (let x = 0; x < 16 && !rooted; x++) {
            rooted = isGreen(pixelAt(sprite, x, y));
          }
        }
        expect(rooted).toBe(true);
      }
    }
  });

  it("gives every flower a bloom that is not green", () => {
    for (const block_type of FLOWER_BLOCK_TYPES) {
      const sprite = renderFlowerBlockSprite(block_type, 0);
      let bloom = 0;
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const rgba = pixelAt(sprite, x, y);
          if (rgba[3] === 255 && !isGreen(rgba)) bloom++;
        }
      }
      expect(bloom).toBeGreaterThanOrEqual(9);
    }
  });

  it("draws every flower type differently", () => {
    const keys = FLOWER_BLOCK_TYPES.map((block_type) =>
      Array.from(renderFlowerBlockSprite(block_type, 0).data).join(","),
    );
    expect(new Set(keys).size).toBe(FLOWER_BLOCK_TYPES.length);
  });

  it("gives every wildflower and tulip look its own petal colour", () => {
    const wildflowerHeads = FLOWER_VARIANTS.map((variant) =>
      pixelAt(renderFlowerSprite(variant), 6, 2).join(","),
    );
    expect(new Set(wildflowerHeads).size).toBe(FLOWER_VARIANTS.length);
    const tulipHeads = TULIP_VARIANTS.map((variant) =>
      pixelAt(renderTulipSprite(variant), 6, 2).join(","),
    );
    expect(new Set(tulipHeads).size).toBe(TULIP_VARIANTS.length);
    // Looks of one flower share a silhouette
    for (const variant of TULIP_VARIANTS) {
      const a = renderTulipSprite(TULIP_VARIANTS[0]!);
      const b = renderTulipSprite(variant);
      for (let i = 3; i < a.data.length; i += 4) {
        expect(a.data[i]).toBe(b.data[i]!);
      }
    }
  });

  it("draws every look of a many-looked flower on one silhouette, each in its own colours", () => {
    for (const block_type of FLOWER_BLOCK_TYPES) {
      const count = getFlowerBlockVariantCount(block_type);
      if (count < 2) continue;
      const renders = Array.from({ length: count }, (_, variant) =>
        renderFlowerBlockSprite(block_type, variant),
      );
      const first = renders[0]!;
      for (const render of renders) {
        for (let i = 3; i < first.data.length; i += 4) {
          expect(render.data[i]).toBe(first.data[i]!);
        }
      }
      expect(new Set(renders.map((render) => Array.from(render.data).join(","))).size).toBe(count);
    }
    expect(getFlowerBlockVariantCount("DANDELION")).toBe(DANDELION_VARIANTS.length);
    expect(getFlowerBlockVariantCount("ORCHID")).toBe(ORCHID_VARIANTS.length);
    expect(getFlowerBlockVariantCount("LILY")).toBe(LILY_VARIANTS.length);
  });

  it("falls back to the first look for an out-of-range variant", () => {
    const first = renderFlowerBlockSprite("TULIP", 0);
    const fallback = renderFlowerBlockSprite("TULIP", 99);
    expect(Array.from(fallback.data)).toEqual(Array.from(first.data));
  });
});
