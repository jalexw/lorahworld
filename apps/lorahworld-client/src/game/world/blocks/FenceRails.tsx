"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { InstancedMesh, Matrix4 } from "three";
import { FENCE_BLOCK_TYPES, getBlockTypeDefinition, type FenceBlockType } from "@lorahworld/common/Blocks";
import useBlocksStore from "@/stores/useBlocksStore";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { createBlockMaterial, disposeBlockMaterial, getFenceRailGeometry, type BlockMaterial } from "./block-appearance";
import { fenceRailMatrix, sameFenceRails, selectLoadedFenceRails, type IFenceRail } from "./fence-rails";

extend({ InstancedMesh });

/** The rail buffer's smallest allocation; it doubles past that as fences are built. */
const MIN_RAIL_CAPACITY = 64;

function railCapacityFor(count: number): number {
  let capacity: number = MIN_RAIL_CAPACITY;
  while (capacity < count) {
    capacity *= 2;
  }
  return capacity;
}

const matrix = new Matrix4();

function writeRails(mesh: InstancedMesh, rails: readonly IFenceRail[]): void {
  rails.forEach((rail, index) => {
    mesh.setMatrixAt(index, fenceRailMatrix(rail, matrix));
  });
  mesh.count = rails.length;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

const NO_RAILS: readonly IFenceRail[] = [];

/** The rails of one kind of fence, drawn as instances of its run between posts. */
function FenceRailMesh({
  block_type,
  rails,
}: {
  block_type: FenceBlockType;
  rails: readonly IFenceRail[];
}): ReactElement | null {
  // The rails wet in the rain like the posts (the same weather-patched material)
  const material = useMemo((): BlockMaterial => createBlockMaterial(block_type), [block_type]);
  useEffect(() => {
    return (): void => {
      disposeBlockMaterial(material);
    };
  }, [material]);

  // Grows to fit; never shrinks while mounted (fences are few)
  const capacityRef = useRef<number>(MIN_RAIL_CAPACITY);
  capacityRef.current = Math.max(capacityRef.current, railCapacityFor(rails.length));
  const capacity: number = capacityRef.current;

  // Written in the commit — from the ref callback when a mesh attaches, and
  // from a layout effect when the rails change under it (see BlocksRenderer)
  const meshRef = useRef<InstancedMesh | null>(null);
  const railsRef = useRef<readonly IFenceRail[]>(rails);
  railsRef.current = rails;
  const attachMesh = useCallback((mesh: InstancedMesh | null): void => {
    meshRef.current = mesh;
    if (mesh) {
      writeRails(mesh, railsRef.current);
    }
  }, []);
  useLayoutEffect(() => {
    if (meshRef.current) {
      writeRails(meshRef.current, rails);
    }
  }, [rails]);

  if (rails.length === 0) {
    return null;
  }
  const shape = getBlockTypeDefinition(block_type).shape;
  return (
    <instancedMesh
      key={capacity}
      ref={attachMesh}
      args={[getFenceRailGeometry(shape === "picket_fence" ? "picket_fence" : "fence"), material, capacity]}
      castShadow
      receiveShadow
    />
  );
}

/**
 * The rails of every loaded fence (see `fence-rails.ts`): per kind of
 * fence — oak, white picket — one instanced mesh of its run between posts,
 * each instance stretched from a post to the next post or the wall it
 * meets. Re-worked out whenever the blocks change, from the fences each
 * chunk was filtered for once, and rewritten only when a kind's rails did —
 * a fence placed or broken, a chunk with fences streamed. The posts
 * themselves are ordinary block instances (`BlocksRenderer`).
 */
export default function FenceRails(): ReactElement {
  const block_chunks = useBlocksStore((store) => store.block_chunks);
  const previousRef = useRef<Partial<Record<FenceBlockType, IFenceRail[]>>>({});
  const railsByType = useMemo((): Partial<Record<FenceBlockType, IFenceRail[]>> => {
    const all = measurePerf("blocks.fenceRails", () => selectLoadedFenceRails(block_chunks));
    const next: Partial<Record<FenceBlockType, IFenceRail[]>> = {};
    for (const block_type of FENCE_BLOCK_TYPES) {
      const rails: IFenceRail[] = all.filter((rail) => rail.block_type === block_type);
      const previous: IFenceRail[] | undefined = previousRef.current[block_type];
      // Keep the previous list while it is the same, so its mesh is not rewritten
      next[block_type] = previous && sameFenceRails(rails, previous) ? previous : rails;
    }
    previousRef.current = next;
    return next;
  }, [block_chunks]);

  return (
    <>
      {FENCE_BLOCK_TYPES.map((block_type) => (
        <FenceRailMesh key={block_type} block_type={block_type} rails={railsByType[block_type] ?? NO_RAILS} />
      ))}
    </>
  );
}
