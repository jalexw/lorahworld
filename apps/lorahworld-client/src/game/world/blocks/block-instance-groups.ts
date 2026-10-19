// block-instance-groups.ts
//
// Splits the loaded blocks into the groups the renderer draws as one
// InstancedMesh each (a block type's variant). Each chunk is grouped on its
// own (once per chunk record, see BlocksRenderer), so a group is the
// segments its chunks hold — and a group whose segments are all the
// previous grouping's is returned as the previous group object, so its mesh
// skips the rewrite; one that gained or lost segments tells its mesh
// exactly which (`block-instance-layout.ts`). Streaming a column of chunks
// in therefore writes the new chunks' instances, not every block of every
// type in the loaded world. Pure.

import {
  getWorldBlockFacing,
  type BlockType,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import {
  computeBlockInstancePlacement,
  type IBlockInstancePlacement,
} from "./block-instance-placement";

/** One chunk's blocks of a group. */
export interface IBlockInstanceSegment {
  block_type: BlockType;
  variant: number;
  blocks: WorldBlockDefinition[];
}

/** A group of blocks drawn with one geometry + material: a type's variant. */
export interface IBlockInstanceGroup {
  block_type: BlockType;
  variant: number;
  /** The group's blocks, one segment per chunk holding any (each kept while its chunk is). */
  segments: readonly (readonly WorldBlockDefinition[])[];
  /** Blocks across the segments. */
  count: number;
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

function sameSegments(
  a: readonly (readonly WorldBlockDefinition[])[],
  b: readonly (readonly WorldBlockDefinition[])[],
): boolean {
  return a.length === b.length && a.every((segment, i) => segment === b[i]);
}

/** One chunk's blocks by type variant, in the chunk's order. */
export function groupChunkForInstancing(
  blocks: Iterable<WorldBlockDefinition>,
): IBlockInstanceSegment[] {
  const grouped = new Map<InstanceGroupKey, IBlockInstanceSegment>();
  for (const block of blocks) {
    const { variant } = blockInstancePlacementOf(block);
    const key: InstanceGroupKey = `${block.block_type}#${variant}`;
    const segment = grouped.get(key);
    if (segment) {
      segment.blocks.push(block);
    } else {
      grouped.set(key, { block_type: block.block_type, variant, blocks: [block] });
    }
  }
  return [...grouped.values()];
}

/**
 * The groups across every chunk's segments, in chunk order. A group whose
 * segments are exactly the previous grouping's (same arrays, same order —
 * the store keeps its chunks in insertion order) is returned as the
 * previous group object, so its mesh can skip the rewrite.
 */
export function groupBlocksForInstancing(
  chunks: Iterable<readonly IBlockInstanceSegment[]>,
  previous: readonly IBlockInstanceGroup[] = [],
): IBlockInstanceGroup[] {
  const grouped = new Map<InstanceGroupKey, IBlockInstanceGroup & {
    segments: (readonly WorldBlockDefinition[])[];
  }>();
  for (const segments of chunks) {
    for (const { block_type, variant, blocks } of segments) {
      const key: InstanceGroupKey = `${block_type}#${variant}`;
      const group = grouped.get(key);
      if (group) {
        group.segments.push(blocks);
        group.count += blocks.length;
      } else {
        grouped.set(key, { block_type, variant, segments: [blocks], count: blocks.length });
      }
    }
  }
  const previousByKey = new Map<InstanceGroupKey, IBlockInstanceGroup>();
  for (const group of previous) {
    previousByKey.set(instanceGroupKey(group), group);
  }
  return [...grouped.entries()].map(([key, group]): IBlockInstanceGroup => {
    const before = previousByKey.get(key);
    return before && sameSegments(before.segments, group.segments) ? before : group;
  });
}
