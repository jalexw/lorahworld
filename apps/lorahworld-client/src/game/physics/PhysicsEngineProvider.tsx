"use client";

import type { IPhysicsEngine } from "@lorahworld/common/physics";
import PhysicsEngineContext from "@/contexts/PhysicsEngineContext";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import useTerrainStore from "@/stores/useTerrainStore";
import useBlocksStore from "@/stores/useBlocksStore";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import { countPerfEvent, measurePerf } from "@/game/perf/frame-profiler-instance";
import ClientWorldCollision from "./client-world-collision";
import { setActiveWorldCollision } from "./active-world-collision";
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

  // Keep client-side prediction colliding with the same world the server
  // simulates: update the world collision whenever terrain loads OR blocks
  // change (solid blocks are walls, floors and ceilings). The update is
  // incremental (`client-world-collision.ts`: the pieces and chunks that
  // came and went) and coalesced to one per animation frame — a chunk
  // payload plus its block edits land as several store updates in the same
  // beat.
  useEffect(() => {
    let cancelled = false;
    let scheduled: number | null = null;
    const world = new ClientWorldCollision(DefaultChunkSize);
    const applyWorldCollision = (): void => {
      measurePerf("physics.worldCollision", (): void => {
        const sync = world.sync(
          useTerrainStore.getState().terrain_map,
          useBlocksStore.getState().block_chunks,
        );
        countPerfEvent("physics.chunksIndexed", sync.chunks_indexed);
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
    engine.setWorldCollision(world.collision);
    setActiveWorldCollision(world.collision);
    const unsubscribeTerrain = useTerrainStore.subscribe(
      (store) => store.terrain_map,
      scheduleApplyWorldCollision,
    );
    const unsubscribeBlocks = useBlocksStore.subscribe(
      (store) => store.block_chunks,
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
      engine.setWorldCollision(null);
      setActiveWorldCollision(null);
    };
  }, [engine]);

  return (
    <PhysicsEngineContext.Provider value={engine}>
      {children}
    </PhysicsEngineContext.Provider>
  );
}

export default PhysicsEngineProvider;
