import { describe, expect, it } from "bun:test";
import {
  brickTexelAt,
  fieldstoneTexelAt,
  type IBrickLayer,
} from "./masonry-texture-layers";
import { renderBlockFaceTexture } from "./block-face-textures";
import { MASONRY_FACE_TEXTURE_RECIPES } from "./masonry-face-textures";
import type { IPixelImage } from "./pixel-textures";

const SIZE = 16;
const BRICKS: IBrickLayer = MASONRY_FACE_TEXTURE_RECIPES.STONE_BRICKS!.bricks!;

function brightness(image: IPixelImage, x: number, y: number): number {
  const offset = (y * image.width + x) * 4;
  return image.data[offset]! + image.data[offset + 1]! + image.data[offset + 2]!;
}

describe("brick courses", () => {
  it("runs a mortar row along the foot of every course", () => {
    for (let y = 0; y < SIZE; y++) {
      const mortarRow = y % BRICKS.course === BRICKS.course - 1;
      for (let x = 0; x < SIZE; x++) {
        if (mortarRow) {
          expect(brickTexelAt(x, y, SIZE, BRICKS).mortar).toBe(true);
        }
      }
    }
  });

  it("staggers the joints of alternate courses by half a brick", () => {
    const joints = (y: number): number[] =>
      Array.from({ length: SIZE }, (_, x) => x).filter(
        (x) => brickTexelAt(x, y, SIZE, BRICKS).mortar,
      );
    const first = joints(0);
    const second = joints(BRICKS.course);
    expect(first.length).toBe(SIZE / BRICKS.length);
    expect(second.length).toBe(SIZE / BRICKS.length);
    expect(second).toEqual(first.map((x) => (x + SIZE - BRICKS.length / 2) % SIZE).sort((a, b) => a - b));
    // ...and the pattern repeats every two courses, tiling down the face
    expect(joints(2 * BRICKS.course)).toEqual(first);
  });

  it("tiles across the texture edge", () => {
    for (let y = 0; y < SIZE; y++) {
      expect(brickTexelAt(-1, y, SIZE, BRICKS)).toEqual(brickTexelAt(SIZE - 1, y, SIZE, BRICKS));
      expect(brickTexelAt(3, y - SIZE, SIZE, BRICKS)).toEqual(brickTexelAt(3, y, SIZE, BRICKS));
    }
  });
});

describe("fieldstones", () => {
  it("wraps its cells at the texture edge, so cobblestone tiles", () => {
    for (let i = 0; i < SIZE; i++) {
      const here = fieldstoneTexelAt(i, (i * 7) % SIZE, SIZE, 99, 3);
      const wrapped = fieldstoneTexelAt(i + SIZE, ((i * 7) % SIZE) - SIZE, SIZE, 99, 3);
      expect(wrapped.cell).toEqual(here.cell);
      expect(wrapped.edge).toBeCloseTo(here.edge, 6);
    }
  });
});

describe("masonry textures", () => {
  it("lays stone bricks with pale mortar lines between grey bricks", () => {
    const face = renderBlockFaceTexture("STONE_BRICKS")!;
    let mortar = 0;
    let mortarCount = 0;
    let brick = 0;
    let brickCount = 0;
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        if (brickTexelAt(x, y, SIZE, BRICKS).mortar) {
          mortar += brightness(face, x, y);
          mortarCount++;
        } else {
          brick += brightness(face, x, y);
          brickCount++;
        }
      }
    }
    expect(mortar / mortarCount).toBeGreaterThan((brick / brickCount) * 1.15);
    // Grey: no channel strays far from the others
    for (let i = 0; i < face.data.length; i += 4) {
      expect(Math.abs(face.data[i]! - face.data[i + 2]!)).toBeLessThan(24);
    }
  });

  it("packs cobblestone's stones of several shades in darker mortar", () => {
    const face = renderBlockFaceTexture("COBBLESTONE")!;
    const recipe = MASONRY_FACE_TEXTURE_RECIPES.COBBLESTONE!;
    const { cells, mortar_width } = recipe.fieldstones!;
    let mortarPixels = 0;
    let mortar = 0;
    let stone = 0;
    const stoneShades = new Map<string, number[]>();
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const texel = fieldstoneTexelAt(x, y, SIZE, recipe.seed, cells);
        if (texel.edge < mortar_width / 2) {
          mortarPixels++;
          mortar += brightness(face, x, y);
        } else {
          stone += brightness(face, x, y);
          const key = texel.cell.join(",");
          stoneShades.set(key, [...(stoneShades.get(key) ?? []), brightness(face, x, y)]);
        }
      }
    }
    const stonePixels = SIZE * SIZE - mortarPixels;
    expect(mortarPixels / (SIZE * SIZE)).toBeGreaterThan(0.1);
    expect(mortarPixels / (SIZE * SIZE)).toBeLessThan(0.5);
    expect(mortar / mortarPixels).toBeLessThan((stone / stonePixels) * 0.7);
    // Every cell is a stone of its own, and the stones are not all one shade
    expect(stoneShades.size).toBe(cells * cells);
    const means = [...stoneShades.values()].map(
      (values) => values.reduce((sum, value) => sum + value, 0) / values.length,
    );
    expect(Math.max(...means) - Math.min(...means)).toBeGreaterThan(30);
  });

  it("looks unlike the natural stone, and unlike each other", () => {
    const stone = renderBlockFaceTexture("STONE")!;
    const bricks = renderBlockFaceTexture("STONE_BRICKS")!;
    const cobbles = renderBlockFaceTexture("COBBLESTONE")!;
    expect(bricks.data).not.toEqual(stone.data);
    expect(cobbles.data).not.toEqual(stone.data);
    expect(cobbles.data).not.toEqual(bricks.data);
  });
});
