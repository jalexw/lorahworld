"use client";

import useGameConnection from "@/game/hooks/useGameConnection";
import useHandleTerrainLoadedEvent from "@/game/hooks/useHandleTerrainLoadedEvent";
import useGameLoadingState from "@/hooks/useGameLoadingState";
import type { QueryTerrainRequest } from "@lorahworld/common/world/Terrain";
import {
  type PropsWithChildren,
  type ReactElement,
  useCallback,
  useEffect,
} from "react";

export default function TerrainProvider({
  children,
}: PropsWithChildren): ReactElement {
  useHandleTerrainLoadedEvent();
  const connection = useGameConnection();
  const loading = useGameLoadingState();
  const queryTerrain = useCallback(
    (query: QueryTerrainRequest) => {
      connection.queryTerrain(query);
      return;
    },
    [connection.queryTerrain],
  );

  useEffect(() => {
    if (loading.terrain) {
      // terrain watcher is already setup
      return;
    }

    if (loading.spawn && loading.connection) {
      // spawn & connection are set up, but terrain is not ready yet.
      queryTerrain({
        type: "queryTerrain",
        ranges: [{ min: [0, 0], max: [2, 2] }],
      });
      return;
    } else {
      // waiting on spawn location or game connection
      return;
    }
  }, [loading]);

  return <>{children}</>;
}
