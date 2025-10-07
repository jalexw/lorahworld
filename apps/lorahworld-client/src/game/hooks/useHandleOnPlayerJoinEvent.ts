"use client";

import { useEffect } from "react";
import useGameConnection from "@/game/hooks/useGameConnection";
import type { AnnouncePlayerJoinedEvent } from "@lorahworld/common/JoinGameRequest";
import useDebug from "@/hooks/useDebug";
import usePlayerStore from "@/stores/usePlayerStore";
import useUsername from "@/hooks/useUsername";
import useGameLoadingState, { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";

function useHandleOnPlayerJoinEvent(): void {
  const debug = useDebug();
  const connection = useGameConnection();
  const loading = useGameLoadingState();
  const setLoading = useGameLoadingStateDispatch();
  const username = useUsername();
  const { setLocalPlayer, addRemotePlayer } = usePlayerStore()
  useEffect(() => {
    let cancel: boolean = false;

    function onPlayerJoin(playerJoinEvent: AnnouncePlayerJoinedEvent) {
      if (cancel) return;
      if (playerJoinEvent.username === username) {
        if (debug) {
          console.log("[onPlayerJoin] Server has announced we have joined!")
        }
        setLocalPlayer({
          username,
          appearance: playerJoinEvent.appearance,
          position: playerJoinEvent.spawn_location,
          velocity: [0, 0, 0],
          isMoving: false,
          currentAnimation: 'idle'
        })
        if (!loading.spawn) {
          setLoading(l => ({ ...l, spawn: true }))
        }
        return;
      } else {
        if (debug) {
          console.log("[onPlayerJoin] Another player has joined: ", playerJoinEvent.username)
        }
        addRemotePlayer({
          username: playerJoinEvent.username,
          appearance: playerJoinEvent.appearance,
          position: playerJoinEvent.spawn_location,
          velocity: [0, 0, 0],
          isMoving: false,
          currentAnimation: 'idle'
        })
      }
    }

    connection.io.on('playerJoined', onPlayerJoin)

    const unsubscribe = () => {
      cancel = true;
      connection.io.off('playerJoined', onPlayerJoin);
    }
    return unsubscribe;
  }, [connection, debug, username, loading.spawn, setLoading])
}

export { useHandleOnPlayerJoinEvent, useHandleOnPlayerJoinEvent as default };