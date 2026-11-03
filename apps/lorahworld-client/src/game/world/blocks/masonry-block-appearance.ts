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
// Both are built of the stone of the wall they crown or climb — stone
// bricks, or for the Demon King's ramparts demonstone, its mortar aglow —
// and a village's stairs of their own stuff, oak planks or thatch
// (`SHAPED_BLOCK_MATERIALS`): their faces are cut from that cube's texture
// in cell space (cell-box-faces.ts), so their courses line up with a wall
// of its cubes rather than being squashed into each face. The stone bricks
// and cobblestone themselves are plain textured cubes.

import { BufferGeometry, Color, MeshStandardMaterial } from "three";
import type { BlockShape, BlockType } from "@lorahworld/common/Blocks";
import { getBlockFaceTexture } from "../textures/texture-factory";
import { BLOCK_TYPE_COLORS, CASTLE_WALL_EMISSIVE_INTENSITY, isDemonstone } from "./block-colors";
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
 * The shaped blocks not cut from stone bricks, and the cube each is cut
 * from (the village's stairs; demonstone is `isDemonstone`'s).
 */
export const SHAPED_BLOCK_MATERIALS: Partial<Record<BlockType, BlockType>> = {
  OAK_STAIRS: "OAK_PLANKS",
  THATCH_STAIRS: "THATCH",
};

/** The cube whose stone (or boards, or straw) a shaped block is cut from. */
export function shapedMasonryStone(block_type: BlockType): BlockType {
  if (isDemonstone(block_type)) {
    return "CASTLE_WALL";
  }
  return SHAPED_BLOCK_MATERIALS[block_type] ?? "STONE_BRICKS";
}

/**
 * The material of the shaped masonry — its stone's, matte like the cube
 * (and glowing along the mortar like it, for demonstone) — or null for
 * every other shape.
 */
export function createMasonryBlockMaterial(
  block_type: BlockType,
  shape: BlockShape,
): MeshStandardMaterial | null {
  if (shape !== "stairs" && shape !== "battlement") {
    return null;
  }
  const stone: BlockType = shapedMasonryStone(block_type);
  const map = getBlockFaceTexture(stone);
  const material = new MeshStandardMaterial({
    color: map ? new Color("#FFFFFF") : new Color(BLOCK_TYPE_COLORS[stone]),
    map,
    roughness: 0.95,
  });
  if (isDemonstone(block_type) && map) {
    material.emissive = new Color("#FFFFFF");
    material.emissiveMap = map;
    material.emissiveIntensity = CASTLE_WALL_EMISSIVE_INTENSITY;
  }
  return material;
}
