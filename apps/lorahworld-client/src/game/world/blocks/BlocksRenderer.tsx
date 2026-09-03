"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import {
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import {
  getBlockTypeDefinition,
  type BlockType,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import useBlocksStore from "@/stores/useBlocksStore";
import {
  createBlockMaterial,
  doesBlockShapeCastShadow,
  getBlockShapeGeometry,
} from "./block-appearance";
import { computeBlockInstancePlacement } from "./block-instance-placement";

extend({ InstancedMesh, MeshStandardMaterial });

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

/** A group of blocks drawn with one geometry + material: a type's variant. */
interface IBlockInstanceGroup {
  block_type: BlockType;
  variant: number;
  blocks: WorldBlockDefinition[];
}

type InstanceGroupKey = `${BlockType}#${number}`;

interface IBlockTypeInstancesProps {
  group: IBlockInstanceGroup;
}

/** One InstancedMesh drawing every block of a single type variant. */
function BlockTypeInstances({
  group,
}: IBlockTypeInstancesProps): ReactElement | null {
  const { block_type, variant, blocks } = group;
  const meshRef = useRef<InstancedMesh>(null);
  const shape = getBlockTypeDefinition(block_type).shape;
  const geometry = getBlockShapeGeometry(shape);

  const material = useMemo(
    (): MeshStandardMaterial => createBlockMaterial(block_type, variant),
    [block_type, variant],
  );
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
    const position = new Vector3();
    const rotation = new Quaternion();
    const scale = new Vector3();
    const up = new Vector3(0, 1, 0);
    const count = blocks.length;
    for (let i = 0; i < count; i++) {
      const placement = computeBlockInstancePlacement(
        block_type,
        blocks[i]!.position,
      );
      position.set(...placement.position);
      rotation.setFromAxisAngle(up, placement.yaw);
      scale.setScalar(placement.scale);
      matrix.compose(position, rotation, scale);
      mesh.setMatrixAt(i, matrix);
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
  }, [block_type, blocks]);

  if (blocks.length === 0) {
    return null;
  }

  return (
    <instancedMesh
      // Reallocating (capacity growth/shrink) must rebuild the mesh: the
      // instance buffer size is fixed at construction.
      key={capacity}
      ref={meshRef}
      args={[geometry, material, capacity]}
      // Draw nothing until the layout effect above has written real
      // matrices; it raises the count to the live block total afterwards.
      count={0}
      onUpdate={(mesh: InstancedMesh): void => {
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      }}
      castShadow={doesBlockShapeCastShadow(shape)}
      receiveShadow
    />
  );
}

/**
 * Draws every voxel block the client knows about: one InstancedMesh per
 * block type variant — one draw call per look instead of one mesh per
 * block. Cubes, crossed-plane plants and rock piles each draw their shape's
 * shared geometry with per-instance placement from
 * `block-instance-placement.ts`.
 */
export default function BlocksRenderer(): ReactElement {
  const block_map = useBlocksStore((store) => store.block_map);

  const groups = useMemo((): IBlockInstanceGroup[] => {
    const grouped = new Map<InstanceGroupKey, IBlockInstanceGroup>();
    for (const block of Object.values(block_map)) {
      const { variant } = computeBlockInstancePlacement(
        block.block_type,
        block.position,
      );
      const key: InstanceGroupKey = `${block.block_type}#${variant}`;
      const group = grouped.get(key);
      if (group) {
        group.blocks.push(block);
      } else {
        grouped.set(key, {
          block_type: block.block_type,
          variant,
          blocks: [block],
        });
      }
    }
    return [...grouped.values()];
  }, [block_map]);

  return (
    <group>
      {groups.map(
        (group): ReactElement => (
          <BlockTypeInstances
            key={`${group.block_type}#${group.variant}`}
            group={group}
          />
        ),
      )}
    </group>
  );
}
