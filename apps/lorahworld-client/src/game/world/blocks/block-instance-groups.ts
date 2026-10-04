// block-instance-groups.ts
//
// Splits the block map into the groups the renderer draws as one
// InstancedMesh each (a block type's variant), reusing the previous
// grouping's group objects wherever a group's blocks did not change. The
// renderer rewrites (and re-uploads) a group's whole instance buffer when
// its group changes, so without the reuse breaking one block rewrote every
// block of every type in the loaded world. Pure.

import {
  getWorldBlockFacing,
  type BlockType,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import {
  computeBlockInstancePlacement,
  type IBlockInstancePlacement,
} from "./block-instance-placement";

/** A group of blocks drawn with one geometry + material: a type's variant. */
export interface IBlockInstanceGroup {
  block_type: BlockType;
  variant: number;
  blocks: WorldBlockDefinition[];
}

export type InstanceGroupKey = `${BlockType}#${number}`;

export function instanceGroupKey(group: Pick<IBlockInstanceGroup, "block_type" | "variant">): InstanceGroupKey {
  return `${group.block_type}#${group.variant}`;
}

/**
 * Block definitions are immutable and keep their identity in the blocks
 * store, so each one's placement (three hashes of its cell) is computed once.
 * A growing block that changes stage arrives as a new definition, so its
 * new variant (its stage) is picked up with it — as does a chest whose
 * contents changed, keeping its facing.
 */
const placementCache = new WeakMap<WorldBlockDefinition, IBlockInstancePlacement>();

export function blockInstancePlacementOf(block: WorldBlockDefinition): IBlockInstancePlacement {
  let placement = placementCache.get(block);
  if (!placement) {
    placement = computeBlockInstancePlacement(
      block.block_type,
      block.position,
      block.growth_stage,
      getWorldBlockFacing(block) ?? undefined,
    );
    placementCache.set(block, placement);
  }
  return placement;
}

function sameBlocks(
  a: readonly WorldBlockDefinition[],
  b: readonly WorldBlockDefinition[],
): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

/**
 * Group the blocks by type variant, in block-map order. A group whose
 * blocks are exactly the previous grouping's (same definitions, same order —
 * the store copies its map preserving insertion order) is returned as the
 * previous group object, so its mesh can skip the rewrite.
 */
export function groupBlocksForInstancing(
  blocks: Iterable<WorldBlockDefinition>,
  previous: readonly IBlockInstanceGroup[] = [],
): IBlockInstanceGroup[] {
  const grouped = new Map<InstanceGroupKey, IBlockInstanceGroup>();
  for (const block of blocks) {
    const { variant } = blockInstancePlacementOf(block);
    const key: InstanceGroupKey = `${block.block_type}#${variant}`;
    const group = grouped.get(key);
    if (group) {
      group.blocks.push(block);
    } else {
      grouped.set(key, { block_type: block.block_type, variant, blocks: [block] });
    }
  }
  const previousByKey = new Map<InstanceGroupKey, IBlockInstanceGroup>();
  for (const group of previous) {
    previousByKey.set(instanceGroupKey(group), group);
  }
  return [...grouped.entries()].map(([key, group]): IBlockInstanceGroup => {
    const before = previousByKey.get(key);
    return before && sameBlocks(before.blocks, group.blocks) ? before : group;
  });
}
