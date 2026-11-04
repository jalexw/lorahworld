// fence-rails.ts
//
// Where the loaded fences' rails run (see `fence-block-appearance.ts`):
// from each fence's post out of every side it joins (`fenceJoinedSides` —
// another fence, or a wall): a whole block to the next fence's post, drawn
// once from the fence to its west or north, or half a block into the wall
// it meets. Worked out over every loaded chunk at once, so a fence line
// crossing a chunk border joins up whichever chunk streamed in first, and
// placing or breaking a fence rejoins its neighbours' rails. Each rail is
// the fence's own that draws it — an oak fence's rails, a picket fence's
// rails and pickets — so a line of both joins up in its two kinds. Pure.

import {
  blockCellCenter,
  blockCellMinCorner,
  blockFacingStep,
  fenceJoinedSides,
  isFenceBlockType,
  type BlockFacing,
  type FenceBlockType,
  type BlockType,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import { Matrix4, Quaternion, Vector3 } from "three";
import { blockAtCell, createPerChunkBlockFilter, type TBlockChunks } from "@/stores/block-chunks";

/** One rail pair: from a post's middle, `length` blocks along `yaw`. */
export interface IFenceRail {
  /** The fence that draws it, so the run is drawn in its kind. */
  readonly block_type: FenceBlockType;
  /** The post's middle on its cell floor. */
  readonly position: readonly [number, number, number];
  /** The yaw that turns +x (the rail geometry's run) to the side it runs out of. */
  readonly yaw: number;
  /** A block to the next post, half a block into a wall. */
  readonly length: number;
}

/** The yaw that turns +x towards each side. */
const SIDE_YAW: Record<BlockFacing, number> = {
  east: 0,
  north: Math.PI / 2,
  west: Math.PI,
  south: -Math.PI / 2,
};

/** The sides whose rail to a neighbouring fence a fence draws itself (the other fence draws the rest). */
const DRAWN_TO_FENCES: ReadonlySet<BlockFacing> = new Set(["east", "south"]);

/** The rails of `fences`, given what stands in each cell. */
export function fenceRailsOf(
  fences: Iterable<WorldBlockDefinition>,
  blockTypeAt: (x: number, y: number, z: number) => BlockType | undefined,
): IFenceRail[] {
  const rails: IFenceRail[] = [];
  for (const fence of fences) {
    const [x, y, z] = fence.position;
    for (const side of fenceJoinedSides(blockTypeAt, fence.position)) {
      const [dx, dz] = blockFacingStep(side);
      const neighbour = blockTypeAt(x + dx, y, z + dz);
      const to_fence: boolean = neighbour !== undefined && isFenceBlockType(neighbour);
      if (to_fence && !DRAWN_TO_FENCES.has(side)) {
        continue;
      }
      rails.push({
        block_type: fence.block_type as FenceBlockType,
        position: [blockCellCenter(x), blockCellMinCorner(y), blockCellCenter(z)],
        yaw: SIDE_YAW[side],
        length: to_fence ? 1 : 0.5,
      });
    }
  }
  return rails;
}

/** The fences of the loaded chunks, each chunk filtered once. */
const fencesOf = createPerChunkBlockFilter((block) => isFenceBlockType(block.block_type));

/** {@link fenceRailsOf} over the loaded chunks. */
export function selectLoadedFenceRails(block_chunks: TBlockChunks): IFenceRail[] {
  return fenceRailsOf(fencesOf(block_chunks), (x, y, z) => blockAtCell(block_chunks, x, y, z)?.block_type);
}

/** Whether two rail lists are the same rails in the same order. */
export function sameFenceRails(a: readonly IFenceRail[], b: readonly IFenceRail[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (rail, i) =>
        rail.block_type === b[i]!.block_type &&
        rail.yaw === b[i]!.yaw &&
        rail.length === b[i]!.length &&
        rail.position.every((value, axis) => value === b[i]!.position[axis]),
    )
  );
}

const UP = new Vector3(0, 1, 0);
const rotation = new Quaternion();
const translation = new Vector3();
const stretch = new Vector3();

/** A rail's instance matrix: the rail geometry stretched to its length, turned and set on its post. */
export function fenceRailMatrix(rail: IFenceRail, target: Matrix4 = new Matrix4()): Matrix4 {
  rotation.setFromAxisAngle(UP, rail.yaw);
  translation.set(rail.position[0], rail.position[1], rail.position[2]);
  stretch.set(rail.length, 1, 1);
  return target.compose(translation, rotation, stretch);
}
