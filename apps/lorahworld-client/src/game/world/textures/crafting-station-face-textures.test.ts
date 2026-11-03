import { describe, expect, it } from "bun:test";
import { CRAFTING_STATION_BLOCK_TYPES } from "@lorahworld/common/Blocks";
import { isPaintedBlockType } from "./painted-block-faces";
import {
  CRAFTING_STATION_FACES,
  compositePixelImage,
  renderPaintedBlockFace,
} from "./crafting-station-face-textures";
import { renderBlockFaceTexture } from "./block-face-textures";
import { BLOCK_FACE_TEXTURE_SIZE, renderSurfaceTexture, type IPixelImage } from "./pixel-textures";

/** How many pixels of two same-sized images differ. */
function differingPixels(a: IPixelImage, b: IPixelImage): number {
  let differing = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    if (
      a.data[i] !== b.data[i] ||
      a.data[i + 1] !== b.data[i + 1] ||
      a.data[i + 2] !== b.data[i + 2]
    ) {
      differing++;
    }
  }
  return differing;
}

describe("the crafting stations' faces", () => {
  it("paints every station, and nothing else", () => {
    for (const block_type of CRAFTING_STATION_BLOCK_TYPES) {
      expect(isPaintedBlockType(block_type)).toBe(true);
    }
    expect(isPaintedBlockType("STONE")).toBe(false);
    expect(isPaintedBlockType("CHEST")).toBe(false);
  });

  it("draws furniture over the wood on the sides and the top, and leaves the underside bare", () => {
    for (const block_type of CRAFTING_STATION_BLOCK_TYPES) {
      const faces = CRAFTING_STATION_FACES[block_type];
      for (const face of ["side", "top"] as const) {
        const painted = renderBlockFaceTexture(block_type, face)!;
        const wood = renderSurfaceTexture(faces[face].recipe, BLOCK_FACE_TEXTURE_SIZE);
        expect(painted.width).toBe(BLOCK_FACE_TEXTURE_SIZE);
        expect(painted.height).toBe(BLOCK_FACE_TEXTURE_SIZE);
        // A good share of the face is the furniture, not the boards
        expect(differingPixels(painted, wood)).toBeGreaterThan(40);
        // Every pixel is solid: the cube stays opaque
        for (let i = 3; i < painted.data.length; i += 4) {
          expect(painted.data[i]).toBe(255);
        }
      }
      const bottom = renderBlockFaceTexture(block_type, "bottom")!;
      expect(differingPixels(bottom, renderSurfaceTexture(faces.bottom.recipe, BLOCK_FACE_TEXTURE_SIZE))).toBe(0);
    }
  });

  it("tells the two stations apart on every face", () => {
    for (const face of ["side", "top", "bottom"] as const) {
      const workbench = renderBlockFaceTexture("WORKBENCH", face)!;
      const table = renderBlockFaceTexture("ALCHEMY_TABLE", face)!;
      expect(differingPixels(workbench, table)).toBeGreaterThan(100);
    }
  });

  it("is the same every time it is drawn", () => {
    const face = CRAFTING_STATION_FACES.ALCHEMY_TABLE.top;
    expect(renderPaintedBlockFace(face, BLOCK_FACE_TEXTURE_SIZE).data).toEqual(
      renderPaintedBlockFace(face, BLOCK_FACE_TEXTURE_SIZE).data,
    );
  });

  it("composites only the overlay's opaque pixels, and refuses a size mismatch", () => {
    const base: IPixelImage = { width: 2, height: 1, data: new Uint8ClampedArray([1, 2, 3, 255, 4, 5, 6, 255]) };
    const overlay: IPixelImage = { width: 2, height: 1, data: new Uint8ClampedArray([9, 9, 9, 255, 0, 0, 0, 0]) };
    expect(Array.from(compositePixelImage(base, overlay).data)).toEqual([9, 9, 9, 255, 4, 5, 6, 255]);
    expect(Array.from(base.data)).toEqual([1, 2, 3, 255, 4, 5, 6, 255]);
    expect(() => compositePixelImage(base, { width: 1, height: 1, data: new Uint8ClampedArray(4) })).toThrow();
  });
});
