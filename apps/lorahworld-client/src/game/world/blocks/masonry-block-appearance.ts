// masonry-block-appearance.ts
//
// How the shaped masonry looks (see the common package's
// masonry-block-types.ts), split out of block-appearance.ts:
//
//   - `stairs`: a tread half a block high across the front half of the
//     cell, and behind it a step rising to the cell's top — the low tread
//     on the front, which faces south (+z) before the block's facing turns
//     it (block-instance-placement.ts);
//   - `battlement`: a course of masonry half a block high, crowned with a
//     square merlon at each of its four corners, so a row of them along a
//     wall top reads as crenellations — two half-merlons meet over every
//     joint, with a crenel between them in the middle of each block.
//
// Both are built of stone bricks: their faces are cut from the STONE_BRICKS
// texture in cell space (cell-box-faces.ts), so their courses line up with
// a wall of stone brick cubes rather than being squashed into each face.
// The stone bricks and cobblestone themselves are plain textured cubes.

import { BufferGeometry, Color, MeshStandardMaterial } from "three";
import type { BlockShape } from "@lorahworld/common/Blocks";
import { getBlockFaceTexture } from "../textures/texture-factory";
import { BLOCK_TYPE_COLORS } from "./block-colors";
import { CellBoxBuilder } from "./cell-box-faces";

/** How high a stair's front tread rises: half the block. */
export const STAIR_TREAD_HEIGHT = 0.5 as const satisfies number;

/** How high a battlement's base course rises, and how wide each corner merlon is. */
export const BATTLEMENT_BASE_HEIGHT = 0.5 as const satisfies number;
export const BATTLEMENT_MERLON_WIDTH = 5 / 16;

/**
 * The stair: the front tread (the cell's +z half, up to the tread height)
 * and the back step (the -z half, up to the top), split at the tread height
 * so no face is buried inside the solid.
 */
export function createStairsGeometry(): BufferGeometry {
  const t = STAIR_TREAD_HEIGHT;
  return new CellBoxBuilder()
    .box([-0.5, 0, 0], [0.5, t, 0.5], ["+x", "-x", "+y", "-y", "+z"])
    .box([-0.5, 0, -0.5], [0.5, t, 0], ["+x", "-x", "-y", "-z"])
    .box([-0.5, t, -0.5], [0.5, 1, 0], ["+x", "-x", "+y", "+z", "-z"])
    .build();
}

/** The battlement: its base course and the four corner merlons on top. */
export function createBattlementGeometry(): BufferGeometry {
  const h = BATTLEMENT_BASE_HEIGHT;
  const m = BATTLEMENT_MERLON_WIDTH;
  const builder = new CellBoxBuilder().box([-0.5, 0, -0.5], [0.5, h, 0.5]);
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const [x0, x1] = sx < 0 ? [-0.5, -0.5 + m] : [0.5 - m, 0.5];
      const [z0, z1] = sz < 0 ? [-0.5, -0.5 + m] : [0.5 - m, 0.5];
      // Standing on the base course: no floor face
      builder.box([x0, h, z0], [x1, 1, z1], ["+x", "-x", "+y", "+z", "-z"]);
    }
  }
  return builder.build();
}

/** The geometry of a masonry shape, or null for every other shape. */
export function createMasonryShapeGeometry(shape: BlockShape): BufferGeometry | null {
  switch (shape) {
    case "stairs":
      return createStairsGeometry();
    case "battlement":
      return createBattlementGeometry();
    default:
      return null;
  }
}

/**
 * The material of the shaped masonry — stone bricks, matte like the brick
 * cube — or null for every other shape.
 */
export function createMasonryBlockMaterial(shape: BlockShape): MeshStandardMaterial | null {
  if (shape !== "stairs" && shape !== "battlement") {
    return null;
  }
  const map = getBlockFaceTexture("STONE_BRICKS");
  return new MeshStandardMaterial({
    color: map ? new Color("#FFFFFF") : new Color(BLOCK_TYPE_COLORS.STONE_BRICKS),
    map,
    roughness: 0.95,
  });
}
