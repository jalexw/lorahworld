// placement-facing.ts
//
// Which way a block the local player places will face: an orientable block
// (a stair, a chest) turns its front towards whoever places it, read off
// the camera's heading — so a run of stairs climbs away from the builder
// and a chest opens towards them. Every other block has no facing. Pure;
// shared by the right-click placement (useCombatControls.ts, which sends
// it with `placeBlock`) and the placement ghost (BlockPlacementPreview.tsx).

import {
  blockFacingTowardsViewer,
  isOrientableBlockType,
  type BlockFacing,
  type BlockType,
} from "@lorahworld/common/Blocks";

/**
 * The facing a block of this type is placed with by a camera heading
 * `camera_yaw` (forward = (sin, 0, cos), as in useCameraOrientationStore),
 * or undefined for a type that is not orientable.
 */
export function placementFacingForCameraYaw(
  block_type: BlockType,
  camera_yaw: number,
): BlockFacing | undefined {
  if (!isOrientableBlockType(block_type)) {
    return undefined;
  }
  return blockFacingTowardsViewer(Math.sin(camera_yaw), Math.cos(camera_yaw));
}

export default placementFacingForCameraYaw;
