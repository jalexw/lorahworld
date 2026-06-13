"use client";

import type { IPhysicsEngine } from "@lorahworld/common/physics";
import PhysicsEngineContext from "@/contexts/PhysicsEngineContext";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import useTerrainStore from "@/stores/useTerrainStore";
import { createTerrainHeightSampler } from "@lorahworld/common/TerrainGeometry";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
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

  // Keep client-side prediction grounded on the same terrain the server
  // simulates: rebuild the ground height sampler whenever terrain loads.
  useEffect(() => {
    const applyTerrain = (
      terrain_map: Record<string, TerrainDefinition>,
    ): void => {
      engine.setGroundHeightSampler(
        createTerrainHeightSampler(
          Object.values(terrain_map),
          DefaultChunkSize,
        ),
      );
    };
    applyTerrain(useTerrainStore.getState().terrain_map);
    const unsubscribe = useTerrainStore.subscribe(
      (store) => store.terrain_map,
      applyTerrain,
    );
    return (): void => {
      unsubscribe();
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
