"use client";

import {
  blockCellKey,
  getBlockTypeDefinition,
} from "@lorahworld/common/Blocks";
import type { ICameraCollisionWorld } from "@/lib/CameraCollision";
import useBlocksStore from "@/stores/useBlocksStore";
import terrainOnlySampler from "@/game/world/terrain/terrain-only-sampler";

/**
 * Whether a lattice cell holds a block the camera cannot pass through: the
 * solid ones a body collides with. Leaves, flowers, portals and the other
 * decorations let the camera through, as they let the character through.
 */
export function isSolidBlockAtCell(x: number, y: number, z: number): boolean {
  const block = useBlocksStore.getState().block_map[blockCellKey(x, y, z)];
  return !!block && getBlockTypeDefinition(block.block_type).solid;
}

/** The loaded world as the camera collides with it: solid blocks and terrain. */
export function getCameraCollisionWorld(): ICameraCollisionWorld {
  return {
    isSolidBlockAt: isSolidBlockAtCell,
    sampleTerrainHeight: terrainOnlySampler(),
  };
}

export default getCameraCollisionWorld;
