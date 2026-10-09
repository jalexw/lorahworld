import { describe, expect, it } from "bun:test";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { MASONRY_SPRITES } from "./masonry-sprites";
import type { IPixelImage } from "./pixel-textures";

function alphaAt(image: IPixelImage, x: number, y: number): number {
  return image.data[(y * image.width + x) * 4 + 3]!;
}

describe("masonry sprites", () => {
  it("renders a 16×16 icon for items that place their block", () => {
    for (const [id, render] of Object.entries(MASONRY_SPRITES)) {
      const image = render();
      expect(image.width).toBe(16);
      expect(image.height).toBe(16);
      let opaque = 0;
      for (let i = 3; i < image.data.length; i += 4) {
        if (image.data[i] === 255) opaque++;
      }
      expect(opaque).toBeGreaterThan(80);
      expect(getItemTypeDefinition(id as keyof typeof MASONRY_SPRITES).use_action?.kind).toBe(
        "place_block",
      );
    }
  });

  it("draws the stair in profile: a high step and a low tread", () => {
    const stairs = MASONRY_SPRITES.stone_stairs();
    expect(alphaAt(stairs, 2, 2)).toBe(255);
    expect(alphaAt(stairs, 13, 2)).toBe(0);
    expect(alphaAt(stairs, 13, 12)).toBe(255);
  });

  it("draws the battlement's merlons at its ends with a crenel between them", () => {
    const battlement = MASONRY_SPRITES.stone_battlement();
    expect(alphaAt(battlement, 1, 2)).toBe(255);
    expect(alphaAt(battlement, 14, 2)).toBe(255);
    expect(alphaAt(battlement, 8, 2)).toBe(0);
    expect(alphaAt(battlement, 8, 12)).toBe(255);
  });

  it("draws the chest with transparent corners and a brass latch at its centre", () => {
    const chest = MASONRY_SPRITES.chest();
    expect(alphaAt(chest, 0, 0)).toBe(0);
    expect(alphaAt(chest, 15, 15)).toBe(0);
    // The latch: yellow, red and green well above blue
    const offset = (7 * 16 + 7) * 4;
    const [r, g, b] = [chest.data[offset]!, chest.data[offset + 1]!, chest.data[offset + 2]!];
    expect(r).toBeGreaterThan(b + 80);
    expect(g).toBeGreaterThan(b + 60);
  });
});
