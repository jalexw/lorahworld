"use client";

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  BoxGeometry,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
} from "three";
import {
  BLOCK_SIZE,
  BLOCK_TYPES,
  type BlockType,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import useBlocksStore from "@/stores/useBlocksStore";
import { BLOCK_TYPE_COLORS, LEAVES_OPACITY } from "./block-colors";

extend({ InstancedMesh, BoxGeometry, MeshStandardMaterial });

// A generous cap on how many blocks of one type can be drawn at once; the
// instanced mesh is allocated once at this size and instances beyond the
// current count are hidden. Chunk streaming keeps the working set far below
// this in practice.
const MAX_INSTANCES_PER_TYPE = 16_384;

const SHARED_UNIT_BOX = new BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);

interface IBlockTypeInstancesProps {
  block_type: BlockType;
  blocks: readonly WorldBlockDefinition[];
}

/** One InstancedMesh drawing every block of a single type. */
function BlockTypeInstances({
  block_type,
  blocks,
}: IBlockTypeInstancesProps): ReactElement | null {
  const meshRef = useRef<InstancedMesh>(null);

  const material = useMemo((): MeshStandardMaterial => {
    const isLeaves: boolean = block_type === "LEAVES";
    return new MeshStandardMaterial({
      color: new Color(BLOCK_TYPE_COLORS[block_type]),
      roughness: 0.95,
      transparent: isLeaves,
      opacity: isLeaves ? LEAVES_OPACITY : 1,
    });
  }, [block_type]);
  useEffect(() => {
    return (): void => {
      material.dispose();
    };
  }, [material]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) {
      return;
    }
    const matrix = new Matrix4();
    const count = Math.min(blocks.length, MAX_INSTANCES_PER_TYPE);
    for (let i = 0; i < count; i++) {
      const [x, y, z] = blocks[i]!.position;
      // Cells span [x, x+1); the box geometry is centered on its origin
      matrix.setPosition(
        x + BLOCK_SIZE / 2,
        y + BLOCK_SIZE / 2,
        z + BLOCK_SIZE / 2,
      );
      mesh.setMatrixAt(i, matrix);
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
  }, [blocks]);

  if (blocks.length === 0) {
    return null;
  }

  return (
    <instancedMesh
      ref={meshRef}
      args={[SHARED_UNIT_BOX, material, MAX_INSTANCES_PER_TYPE]}
      // Draw nothing until the effect above has written real matrices; it
      // raises the count to the live block total afterwards.
      count={0}
      onUpdate={(mesh: InstancedMesh): void => {
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      }}
      castShadow
      receiveShadow
    />
  );
}

/**
 * Draws every voxel block the client knows about: one InstancedMesh per
 * block type (the first instanced rendering in the client — one draw call
 * per type instead of one mesh per block).
 */
export default function BlocksRenderer(): ReactElement {
  const block_map = useBlocksStore((store) => store.block_map);

  const blocksByType = useMemo(() => {
    const grouped = new Map<BlockType, WorldBlockDefinition[]>();
    for (const block of Object.values(block_map)) {
      const group = grouped.get(block.block_type);
      if (group) {
        group.push(block);
      } else {
        grouped.set(block.block_type, [block]);
      }
    }
    return grouped;
  }, [block_map]);

  return (
    <group>
      {BLOCK_TYPES.map((block_type): ReactElement | null => {
        const blocks = blocksByType.get(block_type);
        if (!blocks || blocks.length === 0) {
          return null;
        }
        return (
          <BlockTypeInstances
            key={block_type}
            block_type={block_type}
            blocks={blocks}
          />
        );
      })}
    </group>
  );
}
