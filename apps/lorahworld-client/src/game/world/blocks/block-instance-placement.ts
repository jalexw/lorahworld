// block-instance-placement.ts
//
// Where, how big and which way round each rendered block instance goes,
// from its lattice cell and its type's shape. Pure (no three.js) so the
// renderer's per-instance transforms are unit-testable:
//
//   - cubes fill their cell: centred, unrotated, unit scale;
//   - cross-plane plants, rock piles and bushes stand on the cell floor,
//     turned to a random yaw and slightly varied in size, so a meadow of one
//     grass sprite never reads as a grid of copies. The variation hashes from the
//     cell, so every client (and every re-render) agrees on it;
//   - every shape is then multiplied by its type's `display_scale` (the
//     bushes are drawn larger than their authored geometry) about the same
//     anchor, so a scaled-up shrub still stands on its cell floor.
//
// Block types with several looks (wildflowers, tulips, orchids... of
// different colours, red and brown mushrooms) also pick a *variant* per
// instance — by region rather than by cell (look-regions.ts), so the plants
// of one patch share a colour; the renderer draws each variant as its own
// instanced mesh. A growing block's variant is its growth stage instead (a
// crop's stalks, a hive's honey — see @lorahworld/common/Farming); the
// farming shapes (tilled soil, crops) lie square in their cell, unrotated and
// unscaled, so a field's furrows line up, and a hive turns its entrance to
// one of the four sides. The made things set down on the floor — a flower
// pot, a lantern, candles, a basket — keep their size and turn by quarter
// turns, so a row of them stands square; the furniture — a table, a chair,
// a tea table, a trellis, a suit of armour (at its display scale, a
// knight's height), a weapon rack, a bed — stands square at its size too,
// a chair, a trellis or a bed turned by its facing like a stair, and so does what hangs on
// a wall (a banner, ivy), its back to the wall behind it.
//
// The solid shapes that are not cubes — stairs, battlements, chests — stand
// on the cell floor square in their cell, unscaled. An orientable block (a
// stair, a chest) is turned about the cell's vertical axis by its facing
// (`blockFacingYaw`): its shape is authored with its front to the south
// (+z), so a chest facing east has its latch on the +x side.

import {
  BLOCK_TYPES,
  DEFAULT_BLOCK_FACING,
  blockCellCenter,
  blockCellMinCorner,
  blockFacingYaw,
  getBlockDisplayScale,
  getBlockGrowthStageCount,
  getBlockTypeDefinition,
  isFlowerBlockType,
  isOrientableBlockType,
  isSolidBlockShape,
  isUndergrowthBlockType,
  type BlockCellPosition,
  type BlockFacing,
  type BlockShape,
  type BlockType,
} from "@lorahworld/common/Blocks";
import { hashLatticePoint } from "@lorahworld/common/Terrain";
import { getFlowerBlockVariantCount } from "../textures/flower-sprites";
import { getUndergrowthBlockVariantCount } from "../textures/undergrowth-sprites";
import { lookRegionVariant } from "./look-regions";

export interface IBlockInstancePlacement {
  /** World-space anchor of the instance: the cell centre for cubes, the centre of the cell floor otherwise. */
  position: [number, number, number];
  /** Rotation about the vertical axis, radians. */
  yaw: number;
  /** Uniform scale: the type's display scale times any per-cell size variation. */
  scale: number;
  /** Which of the type's looks to draw, in [0, variant count). */
  variant: number;
}

const PLACEMENT_SEED = 0xb10c_5eed;

/** Number of distinct looks a block type renders with. */
export function getBlockVariantCount(block_type: BlockType): number {
  const stages: number | null = getBlockGrowthStageCount(block_type);
  if (stages !== null) {
    return stages;
  }
  if (isFlowerBlockType(block_type)) {
    return getFlowerBlockVariantCount(block_type);
  }
  if (isUndergrowthBlockType(block_type)) {
    return getUndergrowthBlockVariantCount(block_type);
  }
  return 1;
}

/** Range of the per-cell size variation of the non-cubic shapes (multiplied by the type's display scale). */
export const DECORATION_MIN_SCALE = 0.8 as const satisfies number;
export const DECORATION_MAX_SCALE = 1 as const satisfies number;

function cellHash(cell: BlockCellPosition, salt: number): number {
  const [x, y, z] = cell;
  return hashLatticePoint(
    (PLACEMENT_SEED + salt) >>> 0,
    x * 73 + y * 7 + salt,
    z * 79 - y * 3 - salt,
  );
}

/** The farming shapes and the carpet, which lie square in their cell (see the header). */
function isSquareFloorShape(shape: BlockShape): boolean {
  return shape === "tilled_soil" || shape === "crop" || shape === "carpet";
}

/** The furniture that always faces south, at its display scale (see the header). */
function isSouthFacingShape(shape: BlockShape): boolean {
  return shape === "banner" || shape === "throne";
}

/**
 * The made things set down on the floor — a flower pot, a lantern — which
 * keep their size (no wild plant's variation) and turn by quarter turns,
 * so a row of them along a path stands square.
 */
function isOrnamentShape(shape: BlockShape): boolean {
  return shape === "flower_pot" || shape === "lantern" || shape === "candles" || shape === "basket";
}

/**
 * The furniture — a table, a chair, a tea table, a trellis, a suit of
 * armour, a weapon rack, a bed — and what hangs on a wall — a banner, ivy — square
 * on the floor, turned by its facing (see the header).
 */
function isFurnitureShape(shape: BlockShape): boolean {
  return (
    shape === "table" ||
    shape === "chair" ||
    shape === "tea_table" ||
    shape === "trellis" ||
    shape === "armor_stand" ||
    shape === "weapon_rack" ||
    shape === "bed" ||
    shape === "wall_banner" ||
    shape === "ivy"
  );
}

/** A growing block's stage as its variant, within its stages. */
function growthStageVariant(block_type: BlockType, growth_stage: number | undefined): number {
  const stages: number = getBlockVariantCount(block_type);
  return Math.max(0, Math.min(stages - 1, growth_stage ?? 0));
}

/**
 * The yaw an orientable block type is turned by for its facing (south when
 * none is given), or null for a type that looks the same from every side.
 */
export function orientableBlockYaw(block_type: BlockType, facing?: BlockFacing): number | null {
  if (!isOrientableBlockType(block_type)) {
    return null;
  }
  return blockFacingYaw(facing ?? DEFAULT_BLOCK_FACING);
}

export function computeBlockInstancePlacement(
  block_type: BlockType,
  cell: BlockCellPosition,
  growth_stage?: number,
  facing?: BlockFacing,
): IBlockInstancePlacement {
  const shape: BlockShape = getBlockTypeDefinition(block_type).shape;
  const display_scale: number = getBlockDisplayScale(block_type);
  const grows: boolean = getBlockGrowthStageCount(block_type) !== null;
  const facing_yaw: number | null = orientableBlockYaw(block_type, facing);
  const [x, y, z] = cell;
  if (shape === "cube") {
    return {
      position: [blockCellCenter(x), blockCellCenter(y), blockCellCenter(z)],
      // A growing cube (the hive) faces one of the four sides, by cell
      yaw: facing_yaw ?? (grows ? Math.floor(cellHash(cell, 3) * 4) * (Math.PI / 2) : 0),
      scale: display_scale,
      variant: grows ? growthStageVariant(block_type, growth_stage) : 0,
    };
  }
  if (isSolidBlockShape(shape)) {
    // Stairs, battlements, chests: square on the cell floor, turned by facing
    return {
      position: [blockCellCenter(x), blockCellMinCorner(y), blockCellCenter(z)],
      yaw: facing_yaw ?? 0,
      scale: display_scale,
      variant: 0,
    };
  }
  if (isSouthFacingShape(shape)) {
    return {
      position: [blockCellCenter(x), blockCellMinCorner(y), blockCellCenter(z)],
      yaw: 0,
      scale: display_scale,
      variant: 0,
    };
  }
  if (isFurnitureShape(shape)) {
    return {
      position: [blockCellCenter(x), blockCellMinCorner(y), blockCellCenter(z)],
      yaw: facing_yaw ?? 0,
      scale: display_scale,
      variant: 0,
    };
  }
  if (isOrnamentShape(shape)) {
    return {
      position: [blockCellCenter(x), blockCellMinCorner(y), blockCellCenter(z)],
      yaw: Math.floor(cellHash(cell, 1) * 4) * (Math.PI / 2),
      scale: display_scale,
      variant: 0,
    };
  }
  if (isSquareFloorShape(shape)) {
    return {
      position: [blockCellCenter(x), blockCellMinCorner(y), blockCellCenter(z)],
      yaw: 0,
      scale: 1,
      variant: grows ? growthStageVariant(block_type, growth_stage) : 0,
    };
  }
  const variant_count = getBlockVariantCount(block_type);
  return {
    position: [blockCellCenter(x), blockCellMinCorner(y), blockCellCenter(z)],
    yaw: cellHash(cell, 1) * Math.PI * 2,
    scale:
      display_scale *
      (DECORATION_MIN_SCALE +
        cellHash(cell, 2) * (DECORATION_MAX_SCALE - DECORATION_MIN_SCALE)),
    variant: lookRegionVariant(
      x,
      z,
      (BLOCK_TYPES as readonly BlockType[]).indexOf(block_type),
      variant_count,
    ),
  };
}
