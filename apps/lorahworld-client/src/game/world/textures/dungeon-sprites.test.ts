import { describe, expect, it } from "bun:test";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { DUNGEON_SPRITES } from "./dungeon-sprites";
import type { IPixelImage } from "./pixel-textures";

function alphaAt(image: IPixelImage, x: number, y: number): number {
  return image.data[(y * image.width + x) * 4 + 3]!;
}

describe("dungeon sprites", () => {
  it("renders a 16×16 icon for items that place their block", () => {
    for (const [id, render] of Object.entries(DUNGEON_SPRITES)) {
      const image = render();
      expect(image.width).toBe(16);
      expect(image.height).toBe(16);
      let opaque = 0;
      for (let i = 3; i < image.data.length; i += 4) {
        if (image.data[i] === 255) opaque++;
      }
      expect(opaque).toBeGreaterThan(60);
      expect(getItemTypeDefinition(id as keyof typeof DUNGEON_SPRITES).use_action?.kind).toBe(
        "place_block",
      );
    }
  });

  it("cuts the demonstone stair in profile, and its railing as posts and rails", () => {
    const stairs = DUNGEON_SPRITES.demonstone_stairs();
    expect(alphaAt(stairs, 2, 2)).toBe(255);
    expect(alphaAt(stairs, 13, 2)).toBe(0);
    const railing = DUNGEON_SPRITES.drawbridge_railing();
    expect(alphaAt(railing, 8, 3)).toBe(255); // a rail
    expect(alphaAt(railing, 8, 6)).toBe(0); // between the rails
    expect(alphaAt(railing, 1, 12)).toBe(255); // a post
  });

  it("draws the banner's sigil crimson on its black cloth", () => {
    const banner = DUNGEON_SPRITES.demon_banner();
    const at = (x: number, y: number): number[] => {
      const offset = (y * 16 + x) * 4;
      return [banner.data[offset]!, banner.data[offset + 1]!, banner.data[offset + 2]!];
    };
    const [r, g] = at(8, 7);
    expect(r).toBeGreaterThan(g! + 120);
    expect(at(4, 10)[0]).toBeLessThan(60);
  });
});
