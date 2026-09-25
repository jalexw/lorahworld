"use client";

import { useCallback, useEffect, useEffectEvent, useMemo } from "react";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useDebug from "@/hooks/useDebug";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import {
  AnnouncePlayerSpawnedEvent,
  AnnouncePlayerSpawnScheduledEvent,
} from "@lorahworld/common/SocketEvents";
import usePlayerSpawnDetailsStore, {
  compareSpawnDetails,
  type PlayerSpawnDetails,
} from "@/stores/usePlayerSpawnDetailsStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import useActiveUserUid from "@/hooks/useActiveUserUid";

function useHandlePlayerSpawnEvents(): void {
  const debug = useDebug();
  const connectionRef = useGameServerConnectionRef();
  const loading = useGameLoadingState();
  const setLoading = useGameLoadingStateDispatch();
  const myUid: string = useActiveUserUid();
  // Selected, not the whole store: the movement store changes on every
  // server tick, and a whole-store subscription here re-rendered the game
  // logic provider (and everything it re-creates) at the tick rate.
  const player_spawn_details = usePlayerSpawnDetailsStore(
    (store) => store.player_spawn_details,
  );
  const setSpawnDetails = usePlayerSpawnDetailsStore(
    (store) => store.setSpawnDetails,
  );
  const setPlayerMovement = usePlayerMovementsStore(
    (store) => store.setPlayerMovement,
  );
  const spawns = useMemo(() => player_spawn_details, [player_spawn_details]);

  const setSpawn = useEffectEvent(
    (
      uid: string,
      world: WorldId,
      spawn_location: [number, number, number],
      spawn_time: number,
    ) => {
      function updateUserSpawnDetails() {
        setSpawnDetails(uid, world, spawn_location, spawn_time);
      }

      if (!spawns[uid]) {
        // no spawn yet, definitely needs an update
        updateUserSpawnDetails();
      } else {
        // a spawn has already been set-- does this need to update?
        const existing: PlayerSpawnDetails = spawns[uid];
        if (!compareSpawnDetails(existing, { world, spawn_location, spawn_time })) {
          // an update is required
          updateUserSpawnDetails();
        }
      }

      if (
        uid === myUid &&
        typeof uid === "string" &&
        uid.length > 0
      ) {
        // we are updating the local players spawn position
        if (!loading.spawn) {
          setLoading((loadState) => ({ ...loadState, spawn: true }));
        }
      }
    }
  );

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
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

      setSpawn(e.uid, e.world, e.spawn_location, e.spawn_time);
      setPlayerMovement(
        e.uid,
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
      setSpawn(e.uid, e.world, e.spawn_location, e.spawn_time);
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
  }, [debug, setPlayerMovement]);
}

export { useHandlePlayerSpawnEvents, useHandlePlayerSpawnEvents as default };
