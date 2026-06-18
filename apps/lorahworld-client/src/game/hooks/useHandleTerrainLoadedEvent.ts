"use client";

import { useEffect } from "react";
import useDebug from "@/hooks/useDebug";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import type {
  OnLoadTerrainEvent,
  TerrainDefinition,
} from "@lorahworld/common/Terrain";
import {
  useGameLoadingState,
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import useTerrainStore from "@/stores/useTerrainStore";

export default function useHandleTerrainLoadedEvent(): void {
  const debug = useDebug();
  const connectionRef = useGameServerConnectionRef();
  const loading = useGameLoadingState();
  const dispatchLoading = useGameLoadingStateDispatch();
  const { saveTerrainDefinitions } = useTerrainStore();
  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onTerrainLoaded(terrainLoadedEvent: OnLoadTerrainEvent): void {
      if (cancel) return;
      if (terrainLoadedEvent.type !== "onLoadTerrain") {
        throw new TypeError(
          "onTerrainLoaded handler triggered for event with type !== 'onLoadTerrain'!",
        );
      }
      if (!Array.isArray(terrainLoadedEvent.terrain)) {
        throw new TypeError(
          "Expected a 'terrain' definition list within event data!",
        );
      }
      const terrain_definitions: readonly TerrainDefinition[] =
        terrainLoadedEvent.terrain;

      if (terrain_definitions.length < 1) {
        throw new TypeError(
          "Expected terrain definition list within event to be non-empty!",
        );
      }
      for (const terrain of terrain_definitions) {
        if (terrain.type !== "terrain") {
          throw new TypeError(
            "Expected terrain definition to have 'type' set to 'terrain'",
          );
        }
        if (debug) {
          console.log(
            "[onTerrainLoaded] Loaded terrain from game server: ",
            terrain,
          );
        }
      }
      saveTerrainDefinitions(terrain_definitions);
      if (!loading.terrain) {
        dispatchLoading((loadState) => ({ ...loadState, terrain: true }));
      }
    }

    connection.io.on("terrainLoaded", onTerrainLoaded);

    const unsubscribe = (): void => {
      cancel = true;
      connection.io.off("terrainLoaded", onTerrainLoaded);
    };
    return unsubscribe;
  }, [debug, loading.terrain, dispatchLoading]);
}
