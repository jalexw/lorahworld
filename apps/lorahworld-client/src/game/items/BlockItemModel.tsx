"use client";

import type { ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { BoxGeometry, Mesh, MeshStandardMaterial } from "three";
import type { BlockType } from "@lorahworld/common/Blocks";
import {
  BLOCK_TYPE_COLORS,
  LEAVES_OPACITY,
  PORTAL_OPACITY,
} from "@/game/world/blocks/block-colors";

extend({ BoxGeometry, Mesh, MeshStandardMaterial });

/** Edge length of the miniature block carried in hand. */
const HELD_BLOCK_SIZE = 0.28;

export interface BlockItemModelProps {
  block_type: BlockType;
}

/**
 * In-hand model for every block item: a miniature cube of the block's color,
 * matching the full-size voxels the item places. Follows the held-item
 * convention (see {@link HeldItemModel}): grip at the origin, item extent
 * along +Y — the cube floats just above the fist.
 */
export default function BlockItemModel({
  block_type,
}: BlockItemModelProps): ReactElement {
  const isLeaves: boolean = block_type === "LEAVES";
  const isPortal: boolean = block_type === "PORTAL";
  return (
    <mesh position={[0, HELD_BLOCK_SIZE / 2 + 0.04, 0]}>
      <boxGeometry
        args={[HELD_BLOCK_SIZE, HELD_BLOCK_SIZE, HELD_BLOCK_SIZE]}
      />
      <meshStandardMaterial
        color={BLOCK_TYPE_COLORS[block_type]}
        roughness={isPortal ? 0.4 : 0.95}
        transparent={isLeaves || isPortal}
        opacity={isLeaves ? LEAVES_OPACITY : isPortal ? PORTAL_OPACITY : 1}
      />
    </mesh>
  );
}
