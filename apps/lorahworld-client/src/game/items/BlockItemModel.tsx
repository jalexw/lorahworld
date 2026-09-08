"use client";

import { useEffect, useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Mesh } from "three";
import { getBlockTypeDefinition, type BlockType } from "@lorahworld/common/Blocks";
import {
  createBlockMaterial,
  disposeBlockMaterial,
  getBlockShapeGeometry,
  type BlockMaterial,
} from "@/game/world/blocks/block-appearance";

extend({ Mesh });

/** Edge length of the miniature block carried in hand. */
const HELD_BLOCK_SIZE = 0.28;
/** Gap between the fist and the miniature. */
const HELD_BLOCK_LIFT = 0.04;

export interface BlockItemModelProps {
  block_type: BlockType;
}

/**
 * In-hand model for every block item: a miniature of the block — a cube of
 * its face texture, a little grass tuft or flower, a pinch of stones —
 * drawn from the same shared geometry and material the world renderer
 * uses, so the item in hand always matches the block it places. Follows the
 * held-item convention (see {@link HeldItemModel}): grip at the origin,
 * item extent along +Y — the miniature floats just above the fist.
 */
export default function BlockItemModel({
  block_type,
}: BlockItemModelProps): ReactElement {
  const shape = getBlockTypeDefinition(block_type).shape;
  const geometry = getBlockShapeGeometry(shape);
  const material = useMemo(
    (): BlockMaterial => createBlockMaterial(block_type),
    [block_type],
  );
  useEffect(() => {
    return (): void => {
      disposeBlockMaterial(material);
    };
  }, [material]);

  // Cube geometry is centred on its origin; the other shapes stand on it.
  const lift: number =
    shape === "cube" ? HELD_BLOCK_SIZE / 2 + HELD_BLOCK_LIFT : HELD_BLOCK_LIFT;

  return (
    <mesh
      geometry={geometry}
      material={material}
      position={[0, lift, 0]}
      scale={HELD_BLOCK_SIZE}
    />
  );
}
