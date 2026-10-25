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
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import useBlocksStore from "@/stores/useBlocksStore";
import {
  createBlockMaterial,
  disposeBlockMaterial,
  doesBlockShapeCastShadow,
  getBlockShapeGeometry,
  type BlockMaterial,
} from "./block-appearance";
import { applyBlockInstanceLayoutPlan } from "./block-instance-mesh";
import {
  planBlockInstanceLayout,
  type IBlockInstanceLayout,
} from "./block-instance-layout";
import { nextInstanceCapacity } from "./instance-capacity";
import { blockGroundLift, isGroundHuggingBlockShape } from "./block-ground-lift";
import { terrainOnlySampler } from "../terrain/terrain-only-sampler";
import { instanceGroupKey, type IBlockInstanceGroup } from "./block-instance-groups";
import { groupLoadedBlocksForInstancing } from "./loaded-block-groups";
import { countPerfEvent, measurePerf } from "@/game/perf/frame-profiler-instance";
import BlockWeatherDriver from "./weather/BlockWeatherDriver";

extend({ InstancedMesh, MeshStandardMaterial });

interface IBlockTypeInstancesProps {
  group: IBlockInstanceGroup;
}

/**
 * One InstancedMesh drawing every block of a single type variant. Memoized
 * on the group object, which the grouping reuses while the group's
 * segments are unchanged — so streaming or editing a chunk touches only the
 * groups that chunk holds, and of those only the chunk's own instances
 * (and the ones after an evicted chunk, slid down over it).
 */
const BlockTypeInstances = memo(function BlockTypeInstances({
  group,
}: IBlockTypeInstancesProps): ReactElement | null {
  const { block_type, variant, segments, count } = group;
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

  // Grows past the allocation at once; shrinks only well below it, so a
  // type whose count hovers about a step does not reallocate every crossing
  const capacityRef = useRef<number>(0);
  capacityRef.current = nextInstanceCapacity(capacityRef.current, count);
  const capacity: number = capacityRef.current;

  // The instances are written whenever the mesh or its segments change, and
  // only then: from the ref callback when a mesh attaches (mounted,
  // remounted at a new capacity, or rebuilt by react-three-fiber, which
  // creates the three.js object in its own commit step), and from a layout
  // effect when the segments change under the same mesh. Waiting for a
  // change alone could leave a fresh mesh never written — a group that
  // arrived in one payload and never changed again (a castle's stone, all
  // streamed in one go) drawn as nothing until the next rejoin. Writing in
  // the commit, before the browser paints, means a new mesh never shows a
  // frame of unwritten instances, and a placed block appears the frame it
  // lands in the store. A fresh mesh is written whole; one already written
  // goes from the layout it holds to the new one (`block-instance-layout`),
  // writing only the segments it has not got. The writer sets the draw
  // count and keeps the mesh's bounding sphere — the one three.js
  // frustum-culls the whole group against — around every instance, so
  // blocks from chunks streamed in later are never culled along with the
  // first chunk's cluster.
  const meshRef = useRef<InstancedMesh | null>(null);
  const segmentsRef = useRef<IBlockInstanceGroup["segments"]>(segments);
  segmentsRef.current = segments;
  const writtenRef = useRef<{
    mesh: InstancedMesh | null;
    /** The buffer's own order of segments and their offsets. */
    layout: IBlockInstanceLayout | null;
    /** The group's segments array that layout was written from. */
    segments: IBlockInstanceGroup["segments"] | null;
  }>({ mesh: null, layout: null, segments: null });
  const syncInstances = useCallback((mesh: InstancedMesh): void => {
    const current = segmentsRef.current;
    const written = writtenRef.current;
    if (written.mesh === mesh && written.segments === current) {
      return;
    }
    const plan = planBlockInstanceLayout(written.mesh === mesh ? written.layout : null, current);
    // Ground cover follows smooth terrain up and down within its cell
    const sampleTerrain = isGroundHuggingBlockShape(shape) ? terrainOnlySampler() : null;
    measurePerf("blocks.writeInstances", (): void =>
      applyBlockInstanceLayoutPlan(
        mesh,
        plan,
        sampleTerrain ? (block) => blockGroundLift(block.position, sampleTerrain) : undefined,
      ),
    );
    countPerfEvent(
      "blocks.instancesWritten",
      plan.writes.reduce((sum, { segment }) => sum + segment.length, 0),
    );
    writtenRef.current = { mesh, layout: plan.layout, segments: current };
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
  }, [segments, syncInstances]);

  if (count === 0) {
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
  const block_chunks = useBlocksStore((store) => store.block_chunks);
  const previousGroupsRef = useRef<readonly IBlockInstanceGroup[]>([]);

  const groups = useMemo((): IBlockInstanceGroup[] => {
    const next = measurePerf("blocks.group", () =>
      groupLoadedBlocksForInstancing(block_chunks, previousGroupsRef.current),
    );
    previousGroupsRef.current = next;
    return next;
  }, [block_chunks]);

  return (
    <group>
      {/** The wind and the wetness every block material shares, once a frame */}
      <BlockWeatherDriver />
      {groups.map(
        (group): ReactElement => (
          <BlockTypeInstances key={instanceGroupKey(group)} group={group} />
        ),
      )}
    </group>
  );
}
