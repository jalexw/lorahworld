"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, type ReactElement } from "react";
import { extend } from "@react-three/fiber";
import { InstancedMesh, Matrix4 } from "three";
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

/**
 * The rails of every loaded fence (see `fence-rails.ts`): one instanced
 * mesh of the fence's rail pair, each instance stretched from a post to the
 * next post or the wall it meets. Re-worked out whenever the blocks change,
 * from the fences each chunk was filtered for once, and rewritten only when
 * the rails did — a fence placed or broken, a chunk with fences streamed.
 * The posts themselves are ordinary block instances (`BlocksRenderer`).
 */
export default function FenceRails(): ReactElement | null {
  const block_chunks = useBlocksStore((store) => store.block_chunks);
  const previousRef = useRef<IFenceRail[]>([]);
  const rails = useMemo((): IFenceRail[] => {
    const next = measurePerf("blocks.fenceRails", () => selectLoadedFenceRails(block_chunks));
    if (sameFenceRails(next, previousRef.current)) {
      return previousRef.current;
    }
    previousRef.current = next;
    return next;
  }, [block_chunks]);

  // The rails wet in the rain like the posts (the same weather-patched material)
  const material = useMemo((): BlockMaterial => createBlockMaterial("OAK_FENCE"), []);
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
  return (
    <instancedMesh
      key={capacity}
      ref={attachMesh}
      args={[getFenceRailGeometry(), material, capacity]}
      castShadow
      receiveShadow
    />
  );
}
