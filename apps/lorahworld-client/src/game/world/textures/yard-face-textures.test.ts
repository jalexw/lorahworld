import { describe, expect, it } from "bun:test";
import { BLOCK_TYPES, YARD_BLOCK_TYPES } from "@lorahworld/common/Blocks";
import { YARD_ITEM_TYPES } from "@lorahworld/common/Inventory";
import { hasEndFaceTexture, renderBlockFaceTexture, type BlockFace } from "./block-face-textures";
import { TERRAIN_TEXTURE_SIZE, renderTerrainTexture, type IPixelImage } from "./pixel-textures";
import { crateOverlay } from "./yard-faces/crate-faces";
import { WOODPILE_END_OVERLAY } from "./yard-faces/woodpile-faces";
import { pixelKey, publicAssetExists } from "./sprite-test-helpers";

function meanColor(image: IPixelImage): [number, number, number] {
  const total: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < image.data.length; i += 4) {
    for (let channel = 0; channel < 3; channel++) {
      total[channel]! += image.data[i + channel]!;
    }
  }
  const pixels: number = image.data.length / 4;
  return [total[0] / pixels, total[1] / pixels, total[2] / pixels];
}

const luma = ([r, g, b]: readonly [number, number, number]): number => r * 0.299 + g * 0.587 + b * 0.114;

const face = (block_type: (typeof YARD_BLOCK_TYPES)[number], which: BlockFace = "side"): IPixelImage =>
  renderBlockFaceTexture(block_type, which)!;

describe("the yard blocks' faces", () => {
  it("clips the hedge from a deeper green than the oak's leaves, the same all round", () => {
    const hedge = meanColor(face("HEDGE"));
    expect(hedge[1]).toBeGreaterThan(hedge[0] + 20);
    expect(luma(hedge)).toBeLessThan(luma(meanColor(renderBlockFaceTexture("LEAVES")!)));
    expect(pixelKey(face("HEDGE", "top"))).toBe(pixelKey(face("HEDGE")));
  });

  it("frames the crate, nails its corners and crosses only its sides with braces", () => {
    const side = crateOverlay(true);
    const lid = crateOverlay(false);
    for (const overlay of [side, lid]) {
      expect(overlay).toHaveLength(16);
      expect([overlay[1]![1], overlay[1]![14], overlay[14]![1], overlay[14]![14]]).toEqual(["n", "n", "n", "n"]);
    }
    // Both braces cross the side; the lid's boards show through
    expect(side[4]![4]).toBe("F");
    expect(side[4]![11]).toBe("f");
    expect(lid[4]![4]).toBe(".");
    expect(lid[4]![11]).toBe(".");
  });

  it("shows the woodpile's cut ends front and back, bark on the other sides", () => {
    expect(BLOCK_TYPES.filter(hasEndFaceTexture)).toEqual(["WOODPILE"]);
    expect(pixelKey(face("WOODPILE", "end"))).not.toBe(pixelKey(face("WOODPILE", "side")));
    // The crate has no end of its own: its front is a side like the rest
    expect(pixelKey(face("CRATE", "end"))).toBe(pixelKey(face("CRATE", "side")));
    // Fresh wood is far paler than the dark between the logs
    const end = face("WOODPILE", "end");
    const red = (x: number, y: number): number => end.data[(y * 16 + x) * 4]!;
    expect(WOODPILE_END_OVERLAY[4]![2]).toBe("W");
    expect(WOODPILE_END_OVERLAY[8]![4]).toBe(".");
    expect(red(2, 4)).toBeGreaterThan(red(4, 8) + 80);
  });

  it("runs the lower row's edge log on into the next pile", () => {
    const keys = [...WOODPILE_END_OVERLAY[12]!];
    expect(keys[0]).not.toBe(".");
    expect(keys[15]).toBe(keys[0]!);
  });

  it("has its rendered icons in public/", () => {
    for (const item of Object.values(YARD_ITEM_TYPES)) {
      expect(publicAssetExists(item.icon_path)).toBe(true);
    }
  });
});

describe("the cobblestone ground", () => {
  const paving = renderTerrainTexture("COBBLESTONE");

  it("is warm grey, unlike the gravel's and the cobblestone block's cooler greys", () => {
    const [r, , b] = meanColor(paving);
    expect(r - b).toBeGreaterThan(8);
    expect(r - b).toBeLessThan(45);
    const block = meanColor(renderBlockFaceTexture("COBBLESTONE")!);
    expect(r - b).toBeGreaterThan(block[0] - block[2]);
  });

  it("tiles without a seam: the step across an edge is no harsher than the steps inside", () => {
    const size: number = TERRAIN_TEXTURE_SIZE;
    const at = (x: number, y: number): number => paving.data[(y * size + x) * 4]!;
    const columnStep = (x: number): number => {
      let total = 0;
      for (let y = 0; y < size; y++) {
        total += Math.abs(at(x, y) - at((x + 1) % size, y)) + Math.abs(at(y, x) - at(y, (x + 1) % size));
      }
      return total / (2 * size);
    };
    const inside = Array.from({ length: size - 1 }, (_, x) => columnStep(x));
    expect(columnStep(size - 1)).toBeLessThanOrEqual(Math.max(...inside));
  });
});
