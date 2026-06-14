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
import usePlayerSpawnDetailsStore, {
  compareSpawnDetails,
  PlayerSpawnDetails,
} from "@/stores/usePlayerSpawnDetailsStore";
import useUsername from "@/hooks/useUsername";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";

function useHandlePlayerSpawnEvents(): void {
  const debug = useDebug();
  const connection = useGameConnection();
  const loading = useGameLoadingState();
  const setLoading = useGameLoadingStateDispatch();
  const { player_spawn_details, setSpawnDetails } =
    usePlayerSpawnDetailsStore();
  const myUsername: string = useUsername();
  const { setPlayerMovement } = usePlayerMovementsStore();
  const spawns = useMemo(() => player_spawn_details, [player_spawn_details]);

  const setSpawn = useCallback(
    (
      username: string,
      spawn_location: [number, number, number],
      spawn_time: number,
    ) => {
      function updateUserSpawnDetails() {
        setSpawnDetails(username, spawn_location, spawn_time);
      }

      if (!spawns[username]) {
        // no spawn yet, definitely needs an update
        updateUserSpawnDetails();
      } else {
        // a spawn has already been set-- does this need to update?
        const existing: PlayerSpawnDetails = spawns[username];
        if (!compareSpawnDetails(existing, { spawn_location, spawn_time })) {
          // an update is required
          updateUserSpawnDetails();
        }
      }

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
    [loading, setLoading, myUsername, setSpawnDetails, spawns],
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
      if (
        typeof e.spawn_time !== "number" ||
        typeof e.spawn_timestamp !== "number"
      ) {
        throw new TypeError(
          "Expected 'spawn_time' and 'spawn_timestamp' to be numbers!",
        );
      }

      setSpawn(e.username, e.spawn_location, e.spawn_time);
      setPlayerMovement(
        e.username,
        e.spawn_time, // spawn tick
        e.spawn_timestamp, // spawn timestamp
        e.world,
        e.spawn_location,
        [0, 0, 0],
      );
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
  }, [connection, debug, setSpawn, setPlayerMovement]);
}

export { useHandlePlayerSpawnEvents, useHandlePlayerSpawnEvents as default };
