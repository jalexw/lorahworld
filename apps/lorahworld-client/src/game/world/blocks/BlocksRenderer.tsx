"use client";

import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactElement,
} from "react";
import { extend } from "@react-three/fiber";
import { DynamicDrawUsage, InstancedMesh, MeshStandardMaterial } from "three";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import useBlocksStore from "@/stores/useBlocksStore";
import {
  createBlockMaterial,
  disposeBlockMaterial,
  doesBlockShapeCastShadow,
  getBlockShapeGeometry,
  type BlockMaterial,
} from "./block-appearance";
import { writeBlockInstances } from "./block-instance-mesh";
import {
  groupBlocksForInstancing,
  instanceGroupKey,
  type IBlockInstanceGroup,
} from "./block-instance-groups";
import { countPerfEvent, measurePerf } from "@/game/perf/frame-profiler-instance";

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

interface IBlockTypeInstancesProps {
  group: IBlockInstanceGroup;
}

/**
 * One InstancedMesh drawing every block of a single type variant. Memoized
 * on the group object, which the grouping reuses while the group's blocks
 * are unchanged — so editing one block rewrites only that block's group.
 */
const BlockTypeInstances = memo(function BlockTypeInstances({
  group,
}: IBlockTypeInstancesProps): ReactElement | null {
  const { block_type, variant, blocks } = group;
  const meshRef = useRef<InstancedMesh>(null);
  const shape = getBlockTypeDefinition(block_type).shape;
  const geometry = getBlockShapeGeometry(shape);

  const material = useMemo(
    (): BlockMaterial => createBlockMaterial(block_type, variant),
    [block_type, variant],
  );
  useEffect(() => {
    return (): void => {
      disposeBlockMaterial(material);
    };
  }, [material]);

  const capacity = instanceCapacityFor(blocks.length);

  // Layout effect (not a plain effect) so the matrices are written before
  // the browser paints: a freshly (re)mounted mesh never shows a frame with
  // count 0, and a newly placed block appears the same frame it lands in
  // the store. `writeBlockInstances` also refreshes the mesh's bounding
  // sphere — the one three.js frustum-culls the whole group against — so
  // blocks from chunks streamed in later are never culled along with the
  // first chunk's cluster.
  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) {
      return;
    }
    measurePerf("blocks.writeInstances", (): void =>
      writeBlockInstances(mesh, blocks),
    );
    countPerfEvent("blocks.instancesWritten", blocks.length);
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
});

/**
 * Draws every voxel block the client knows about: one InstancedMesh per
 * block type variant — one draw call per look instead of one mesh per
 * block. Cubes, crossed-plane plants and rock piles each draw their shape's
 * shared geometry with per-instance placement from
 * `block-instance-placement.ts`.
 */
export default function BlocksRenderer(): ReactElement {
  const block_map = useBlocksStore((store) => store.block_map);
  const previousGroupsRef = useRef<readonly IBlockInstanceGroup[]>([]);

  const groups = useMemo((): IBlockInstanceGroup[] => {
    const next = measurePerf("blocks.group", () =>
      groupBlocksForInstancing(Object.values(block_map), previousGroupsRef.current),
    );
    previousGroupsRef.current = next;
    return next;
  }, [block_map]);

  return (
    <group>
      {groups.map(
        (group): ReactElement => (
          <BlockTypeInstances key={instanceGroupKey(group)} group={group} />
        ),
      )}
    </group>
  );
}
