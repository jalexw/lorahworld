"use client";

import { useEffect, useMemo, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { Mesh } from "three";
import { getBlockTypeDefinition, type BlockType } from "@lorahworld/common/Blocks";
import {
  createBlockMaterial,
  disposeBlockMaterial,
  getBlockItemGeometry,
  type BlockMaterial,
} from "@/game/world/blocks/block-appearance";

import { heldBlockLift, heldBlockScale, heldBlockYaw } from "./held-block-dimensions";

extend({ Mesh });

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
  const geometry = getBlockItemGeometry(shape);
  const material = useMemo(
    (): BlockMaterial => createBlockMaterial(block_type),
    [block_type],
  );
  useEffect(() => {
    return (): void => {
      disposeBlockMaterial(material);
    };
  }, [material]);

  // Cube geometry is centred on its origin; the other shapes stand on it
  // (see held-block-dimensions.ts — a lantern is carried at a hand
  // lantern's size, a bed a little smaller and turned side-on)
  return (
    <mesh
      geometry={geometry}
      material={material}
      position={[0, heldBlockLift(shape), 0]}
      rotation={[0, heldBlockYaw(shape), 0]}
      scale={heldBlockScale(shape)}
    />
  );
}
