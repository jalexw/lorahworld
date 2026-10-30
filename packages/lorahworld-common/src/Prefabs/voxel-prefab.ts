// voxel-prefab.ts
//
// A prefab that is the same blocks wherever it stands (the cottage, a
// goblin camp, a wizard's totem): voxels at offsets from its anchor, turned
// about it by quarter turns — their facings with them — and, where the
// ground falls away under it, propped up on a foundation laid under every
// column whose ground-layer block is solid. Pure.

import { createWorldBlock, type WorldBlockDefinition } from "@/Blocks/Block";
import {
  getBlockTypeDefinition,
  isGrowingBlockType,
  isOrientableBlockType,
  type BlockType,
} from "@/Blocks/BlockType";
import { DEFAULT_BLOCK_FACING, rotateBlockFacing } from "@/Blocks/block-facing";
import type { BlockCellPosition } from "@/Blocks/Block";
import {
  MAX_PREFAB_FOUNDATION_DEPTH,
  type IPrefabBounds,
  type IPrefabDefinition,
  type IPrefabPlacement,
  type IPrefabPlacementContext,
  type PrefabId,
} from "./PrefabType";
import { rotatePrefabOffset } from "./prefab-rotation";
import type { IPrefabVoxel } from "./voxel-model";

export interface IVoxelPrefabSpec {
  readonly prefab_id: PrefabId;
  readonly display_name: string;
  readonly description: string;
  readonly voxels: readonly IPrefabVoxel[];
  /** Laid under each solid ground-layer block, down to the ground. */
  readonly foundation?: BlockType;
  /** Half-width of the square round the anchor it claims at least (a structure's clearing). */
  readonly clear_radius?: number;
}

/** The cells a voxel prefab claims at a placement, from its ground layer up. */
function voxelPrefabBounds(spec: IVoxelPrefabSpec, context: IPrefabPlacementContext): IPrefabBounds {
  const [ax, ay, az] = context.anchor;
  const radius: number = spec.clear_radius ?? 0;
  let [min_x, max_x, min_z, max_z, max_y] = [-radius, radius, -radius, radius, 0];
  for (const { offset } of spec.voxels) {
    const [dx, dz] = rotatePrefabOffset(offset[0], offset[2], context.rotation);
    min_x = Math.min(min_x, dx);
    max_x = Math.max(max_x, dx);
    min_z = Math.min(min_z, dz);
    max_z = Math.max(max_z, dz);
    max_y = Math.max(max_y, offset[1]);
  }
  return { min: [ax + min_x, ay, az + min_z], max: [ax + max_x, ay + max_y, az + max_z] };
}

/** The foundation under each column whose ground-layer block is solid, down to the ground. */
function foundationBlocks(
  foundation: BlockType,
  ground_layer: readonly WorldBlockDefinition[],
  context: IPrefabPlacementContext,
): WorldBlockDefinition[] {
  const groundCellY = context.groundCellY;
  if (!groundCellY) {
    return [];
  }
  const floor_y: number = context.anchor[1];
  const blocks: WorldBlockDefinition[] = [];
  for (const block of ground_layer) {
    if (!getBlockTypeDefinition(block.block_type).solid) {
      continue;
    }
    const [x, , z] = block.position;
    const bottom: number = Math.max(floor_y - MAX_PREFAB_FOUNDATION_DEPTH, groundCellY(x, z));
    for (let y = bottom; y < floor_y; y++) {
      blocks.push(createWorldBlock(foundation, [x, y, z]));
    }
  }
  return blocks;
}

function placeVoxelPrefab(spec: IVoxelPrefabSpec, context: IPrefabPlacementContext): IPrefabPlacement {
  const [ax, ay, az] = context.anchor;
  const blocks: WorldBlockDefinition[] = spec.voxels.map(({ offset, block_type, facing, growth_stage }) => {
    const [dx, dz] = rotatePrefabOffset(offset[0], offset[2], context.rotation);
    const cell: BlockCellPosition = [ax + dx, ay + offset[1], az + dz];
    return createWorldBlock(block_type, cell, {
      ...(isOrientableBlockType(block_type)
        ? { facing: rotateBlockFacing(facing ?? DEFAULT_BLOCK_FACING, context.rotation) }
        : {}),
      ...(isGrowingBlockType(block_type) && growth_stage !== undefined ? { growth_stage } : {}),
    });
  });
  const ground_layer = blocks.filter((block) => block.position[1] === ay);
  return {
    blocks: spec.foundation
      ? [...foundationBlocks(spec.foundation, ground_layer, context), ...blocks]
      : blocks,
    bounds: voxelPrefabBounds(spec, context),
  };
}

/** A prefab definition over a fixed set of voxels. */
export function createVoxelPrefab(spec: IVoxelPrefabSpec): IPrefabDefinition {
  return {
    prefab_id: spec.prefab_id,
    display_name: spec.display_name,
    description: spec.description,
    seeded: false,
    bounds: (context) => voxelPrefabBounds(spec, context),
    place: (context) => placeVoxelPrefab(spec, context),
  };
}
