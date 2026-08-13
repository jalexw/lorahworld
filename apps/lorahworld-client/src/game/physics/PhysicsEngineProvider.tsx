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
  useEffect(() => {
    const applyWorldCollision = (): void => {
      engine.setGroundHeightSampler(
        createWorldGroundHeightSampler(
          Object.values(useTerrainStore.getState().terrain_map),
          Object.values(useBlocksStore.getState().block_map),
          DefaultChunkSize,
        ),
      );
    };
    applyWorldCollision();
    const unsubscribeTerrain = useTerrainStore.subscribe(
      (store) => store.terrain_map,
      applyWorldCollision,
    );
    const unsubscribeBlocks = useBlocksStore.subscribe(
      (store) => store.block_map,
      applyWorldCollision,
    );
    return (): void => {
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
