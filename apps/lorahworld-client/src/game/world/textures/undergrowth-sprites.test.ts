import { describe, expect, it } from "bun:test";
import { UNDERGROWTH_BLOCK_TYPES } from "@lorahworld/common/Blocks";
import {
  MUSHROOM_VARIANTS,
  UNDERGROWTH_SPRITES,
  getUndergrowthBlockVariantCount,
  renderMushroomSprite,
  renderUndergrowthBlockSprite,
} from "./undergrowth-sprites";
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

describe("undergrowth sprites", () => {
  it("has a sprite definition with at least one look for every undergrowth block type", () => {
    for (const block_type of UNDERGROWTH_BLOCK_TYPES) {
      expect(UNDERGROWTH_SPRITES[block_type].variants.length).toBeGreaterThanOrEqual(1);
      expect(getUndergrowthBlockVariantCount(block_type)).toBe(
        UNDERGROWTH_SPRITES[block_type].variants.length,
      );
    }
    expect(getUndergrowthBlockVariantCount("MUSHROOM")).toBe(MUSHROOM_VARIANTS.length);
  });

  it("draws every look one block face in size, sky in the corners, rooted on the ground", () => {
    for (const block_type of UNDERGROWTH_BLOCK_TYPES) {
      for (let variant = 0; variant < getUndergrowthBlockVariantCount(block_type); variant++) {
        const sprite = renderUndergrowthBlockSprite(block_type, variant);
        expect(sprite.width).toBe(BLOCK_SPRITE_TEXTURE_SIZE);
        expect(sprite.height).toBe(BLOCK_SPRITE_TEXTURE_SIZE);
        for (const [x, y] of [[0, 0], [15, 0], [0, 15], [15, 15]] as const) {
          expect(pixelAt(sprite, x, y)[3]).toBe(0);
        }
        const opaque = countOpaque(sprite);
        expect(opaque).toBeGreaterThan(20);
        expect(opaque).toBeLessThan(200);
        let rooted = false;
        for (let x = 0; x < 16; x++) {
          rooted ||= pixelAt(sprite, x, 14)[3] === 255;
        }
        expect(rooted).toBe(true);
      }
    }
  });

  it("draws the fern green and the mushrooms' caps red or brown on one silhouette", () => {
    const fern = renderUndergrowthBlockSprite("FERN");
    for (let i = 0; i < fern.data.length; i += 4) {
      if (fern.data[i + 3] === 255) {
        expect(fern.data[i + 1]!).toBeGreaterThan(fern.data[i]!);
      }
    }
    const red = renderMushroomSprite("red");
    const brown = renderMushroomSprite("brown");
    // The middle of the big cap
    const [r, g, b] = pixelAt(red, 4, 5);
    expect(r!).toBeGreaterThan(g! + b!);
    expect(pixelAt(brown, 4, 5)).not.toEqual(pixelAt(red, 4, 5));
    for (let i = 3; i < red.data.length; i += 4) {
      expect(red.data[i]).toBe(brown.data[i]!);
    }
  });

  it("falls back to the first look for an out-of-range variant", () => {
    expect(Array.from(renderUndergrowthBlockSprite("MUSHROOM", 99).data)).toEqual(
      Array.from(renderUndergrowthBlockSprite("MUSHROOM", 0).data),
    );
  });
});
