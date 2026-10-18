"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactElement,
} from "react";
import { extend } from "@react-three/fiber";
import { DynamicDrawUsage, InstancedMesh, MeshStandardMaterial } from "three";
import {
  getBlockTypeDefinition,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import useBlocksStore from "@/stores/useBlocksStore";
import {
  createBlockMaterial,
  disposeBlockMaterial,
  doesBlockShapeCastShadow,
  getBlockShapeGeometry,
  type BlockMaterial,
} from "./block-appearance";
import { writeBlockInstances } from "./block-instance-mesh";
import { blockGroundLift, isGroundHuggingBlockShape } from "./block-ground-lift";
import { terrainOnlySampler } from "../terrain/terrain-only-sampler";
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

  // The instances are written whenever the mesh or its blocks change, and
  // only then: from the ref callback when a mesh attaches (mounted,
  // remounted at a new capacity, or rebuilt by react-three-fiber, which
  // creates the three.js object in its own commit step), and from a layout
  // effect when the blocks change under the same mesh. Waiting for a block
  // change alone could leave a fresh mesh never written — a group that
  // arrived in one payload and never changed again (a castle's stone, all
  // streamed in one go) drawn as nothing until the next rejoin. Writing in
  // the commit, before the browser paints, means a new mesh never shows a
  // frame of unwritten instances, and a placed block appears the frame it
  // lands in the store. `writeBlockInstances` sets the draw count and
  // refreshes the mesh's bounding sphere — the one three.js frustum-culls
  // the whole group against — so blocks from chunks streamed in later are
  // never culled along with the first chunk's cluster.
  const meshRef = useRef<InstancedMesh | null>(null);
  const blocksRef = useRef<readonly WorldBlockDefinition[]>(blocks);
  blocksRef.current = blocks;
  const writtenRef = useRef<{
    mesh: InstancedMesh | null;
    blocks: readonly WorldBlockDefinition[] | null;
  }>({ mesh: null, blocks: null });
  const syncInstances = useCallback((mesh: InstancedMesh): void => {
    const current: readonly WorldBlockDefinition[] = blocksRef.current;
    if (writtenRef.current.mesh === mesh && writtenRef.current.blocks === current) {
      return;
    }
    // Ground cover follows smooth terrain up and down within its cell
    const sampleTerrain = isGroundHuggingBlockShape(shape) ? terrainOnlySampler() : null;
    measurePerf("blocks.writeInstances", (): void =>
      writeBlockInstances(
        mesh,
        current,
        sampleTerrain ? (block) => blockGroundLift(block.position, sampleTerrain) : undefined,
      ),
    );
    countPerfEvent("blocks.instancesWritten", current.length);
    writtenRef.current = { mesh, blocks: current };
  }, [shape]);
  const attachMesh = useCallback(
    (mesh: InstancedMesh | null): void => {
      meshRef.current = mesh;
      if (mesh) {
        syncInstances(mesh);
      }
    },
    [syncInstances],
  );
  useLayoutEffect(() => {
    if (meshRef.current) {
      syncInstances(meshRef.current);
    }
  }, [blocks, syncInstances]);

  if (blocks.length === 0) {
    return null;
  }

  return (
    <instancedMesh
      // Reallocating (capacity growth/shrink) must rebuild the mesh: the
      // instance buffer size is fixed at construction.
      key={capacity}
      ref={attachMesh}
      args={[geometry, material, capacity]}
      // No `count` prop: the draw count is only ever the instances written
      // (react-three-fiber re-applies props when it rebuilds an object,
      // which would zero a count the ref callback had just set)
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
