"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, type ReactElement } from "react";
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
  blockCellCenter,
  type BlockType,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import useBlocksStore from "@/stores/useBlocksStore";
import {
  BLOCK_TYPE_COLORS,
  LEAVES_OPACITY,
  PORTAL_EMISSIVE_COLOR,
  PORTAL_EMISSIVE_INTENSITY,
  PORTAL_OPACITY,
} from "./block-colors";

extend({ InstancedMesh, BoxGeometry, MeshStandardMaterial });

// Instanced meshes are allocated in steps of this many instances: enough
// headroom that placing blocks rarely reallocates, small enough that a
// sparse type does not waste a huge buffer. When the block count outgrows
// the current allocation the mesh is remounted at the next step (matrices
// are rewritten before paint, so growth never flashes) — blocks are never
// silently dropped for exceeding a fixed cap.
const INSTANCE_ALLOCATION_STEP = 4_096;

/** Smallest allocation step count that fits the given block count. */
function instanceCapacityFor(count: number): number {
  return (
    Math.max(1, Math.ceil(count / INSTANCE_ALLOCATION_STEP)) *
    INSTANCE_ALLOCATION_STEP
  );
}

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
    const isPortal: boolean = block_type === "PORTAL";
    const standard = new MeshStandardMaterial({
      color: new Color(BLOCK_TYPE_COLORS[block_type]),
      roughness: isPortal ? 0.4 : 0.95,
      transparent: isLeaves || isPortal,
      opacity: isLeaves ? LEAVES_OPACITY : isPortal ? PORTAL_OPACITY : 1,
    });
    if (isPortal) {
      // Self-lit so gateways glow through the night (see block-colors.ts)
      standard.emissive = new Color(PORTAL_EMISSIVE_COLOR);
      standard.emissiveIntensity = PORTAL_EMISSIVE_INTENSITY;
    }
    return standard;
  }, [block_type]);
  useEffect(() => {
    return (): void => {
      material.dispose();
    };
  }, [material]);

  const capacity = instanceCapacityFor(blocks.length);

  // Layout effect (not a plain effect) so the matrices are written before
  // the browser paints: a freshly (re)mounted mesh never shows a frame with
  // count 0, and a newly placed block appears the same frame it lands in
  // the store.
  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) {
      return;
    }
    const matrix = new Matrix4();
    const count = blocks.length;
    for (let i = 0; i < count; i++) {
      const [x, y, z] = blocks[i]!.position;
      // The box geometry is centered on its origin
      matrix.setPosition(
        blockCellCenter(x),
        blockCellCenter(y),
        blockCellCenter(z),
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
      // Reallocating (capacity growth/shrink) must rebuild the mesh: the
      // instance buffer size is fixed at construction.
      key={capacity}
      ref={meshRef}
      args={[SHARED_UNIT_BOX, material, capacity]}
      // Draw nothing until the layout effect above has written real
      // matrices; it raises the count to the live block total afterwards.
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
