"use client";

import type { IPhysicsEngine } from "@lorahworld/common/physics";
import PhysicsEngineContext from "@/contexts/PhysicsEngineContext";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import useTerrainStore from "@/stores/useTerrainStore";
import useBlocksStore from "@/stores/useBlocksStore";
import { createWorldGroundHeightSampler } from "@lorahworld/common/Blocks";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import {
  type PropsWithChildren,
  type ReactElement,
  use,
  useEffect,
  useMemo,
} from "react";

export interface PhysicsEngineProviderProps extends PropsWithChildren {
  physicsEnginePromise: Promise<IPhysicsEngine>;
}

export function PhysicsEngineProvider({
  children,
  physicsEnginePromise,
}: PhysicsEngineProviderProps): ReactElement {
  const physicsEngine: IPhysicsEngine = use(physicsEnginePromise);
  const loading = useGameLoadingState();
  const loadingDispatch = useGameLoadingStateDispatch();
  const engine = useMemo(() => physicsEngine, [physicsEngine]);

  useEffect((): void => {
    if (!loading.physics && engine) {
      loadingDispatch((l) => ({ ...l, physics: true }));
    }
  }, [engine, loading.physics, loadingDispatch]);

  // Keep client-side prediction grounded on the same world the server
  // simulates: rebuild the ground height sampler whenever terrain loads OR
  // blocks change (solid blocks are walls/floors in the same heightfield).
  // Rebuilds are coalesced to one per animation frame — a chunk payload plus
  // its block edits land as several store updates in the same beat, and the
  // full-world rebuild is the expensive part.
  useEffect(() => {
    let cancelled = false;
    let scheduled: number | null = null;
    const applyWorldCollision = (): void => {
      measurePerf("physics.groundSampler", (): void => {
        engine.setGroundHeightSampler(
          createWorldGroundHeightSampler(
            Object.values(useTerrainStore.getState().terrain_map),
            Object.values(useBlocksStore.getState().block_map),
            DefaultChunkSize,
          ),
        );
      });
    };
    const hasRaf = typeof requestAnimationFrame === "function";
    const scheduleApplyWorldCollision = (): void => {
      if (scheduled !== null) {
        return;
      }
      const run = (): void => {
        scheduled = null;
        if (!cancelled) {
          applyWorldCollision();
        }
      };
      scheduled = hasRaf
        ? requestAnimationFrame(run)
        : (setTimeout(run, 16) as unknown as number);
    };
    applyWorldCollision();
    const unsubscribeTerrain = useTerrainStore.subscribe(
      (store) => store.terrain_map,
      scheduleApplyWorldCollision,
    );
    const unsubscribeBlocks = useBlocksStore.subscribe(
      (store) => store.block_map,
      scheduleApplyWorldCollision,
    );
    return (): void => {
      cancelled = true;
      if (scheduled !== null) {
        if (hasRaf) {
          cancelAnimationFrame(scheduled);
        } else {
          clearTimeout(scheduled);
        }
        scheduled = null;
      }
      unsubscribeTerrain();
      unsubscribeBlocks();
      engine.setGroundHeightSampler(null);
    };
  }, [engine]);

  return (
    <PhysicsEngineContext.Provider value={engine}>
      {children}
    </PhysicsEngineContext.Provider>
  );
}

export default PhysicsEngineProvider;
