"use client";

import { useCallback, useEffect, useMemo } from "react";
import useGameConnection from "@/game/hooks/useGameConnection";
import useDebug from "@/hooks/useDebug";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import {
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
} from "@lorahworld/common/JoinGameRequest";
import usePlayerSpawnLocationsStore from "@/stores/usePlayerSpawnLocationsStore";
import useUsername from "@/hooks/useUsername";

function useHandlePlayerSpawnEvents(): void {
  const debug = useDebug();
  const connection = useGameConnection();
  const loading = useGameLoadingState();
  const setLoading = useGameLoadingStateDispatch();
  const { spawn_locations, setSpawnLocation } = usePlayerSpawnLocationsStore();
  const myUsername: string = useUsername();

  const setSpawn = useCallback(
    (
      username: string,
      spawn_location: [number, number, number],
      spawn_time: number,
    ) => {
      setSpawnLocation(username, spawn_location);
      if (
        username === myUsername &&
        typeof myUsername === "string" &&
        myUsername.length > 0
      ) {
        // we are updating the local players spawn position
        if (!loading.spawn) {
          setLoading((loadState) => ({ ...loadState, spawn: true }));
        }
      }
    },
    [setSpawnLocation, spawn_locations, loading, setLoading, myUsername],
  );

  useEffect(() => {
    let cancel: boolean = false;

    function onHandlePlayerSpawned(e: AnnouncePlayerSpawnedEvent): void {
      if (cancel) return;
      if (e.type !== "playerSpawned") {
        throw new TypeError(
          "Handler triggered despite type mismatch! Expected 'playerSpawned' event type!",
        );
      }
      setSpawn(e.username, e.spawn_location, e.spawn_time);
      return;
    }

    function onHandlePlayerSpawnScheduled(
      e: AnnouncePlayerSpawnScheduledEvent,
    ): void {
      if (cancel) return;
      if (e.type !== "playerSpawnScheduled") {
        throw new TypeError(
          "Handler triggered despite type mismatch! Expected 'playerSpawnScheduled' event type!",
        );
      }
      setSpawn(e.username, e.spawn_location, e.spawn_time);
      return;
    }

    connection.io.on("playerSpawned", onHandlePlayerSpawned);
    connection.io.on("playerSpawnScheduled", onHandlePlayerSpawnScheduled);

    const unsubscribe = (): void => {
      cancel = true;
      connection.io.off("playerSpawned", onHandlePlayerSpawned);
      connection.io.off("playerSpawnScheduled", onHandlePlayerSpawnScheduled);
    };
    return unsubscribe;
  }, [connection, debug, setSpawn]);
}

export { useHandlePlayerSpawnEvents, useHandlePlayerSpawnEvents as default };
