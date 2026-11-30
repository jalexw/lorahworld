"use client";

import { useEffect } from "react";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useDebug from "@/hooks/useDebug";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import type { PlayerMovementEvent } from "@lorahworld/common/player";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import useUserId from "@/hooks/useActiveUserUid";
import { applyLocalPlayerSpeedStat } from "@/game/hooks/useSyncLocalPlayerSpeedStat";
import { applyLocalPlayerFrictionMultiplier } from "@/game/hooks/useSyncLocalPlayerFrictionMultiplier";
import { applyLocalPlayerMovementEffects } from "@/game/hooks/useSyncLocalPlayerMovementEffects";
import { applyLocalPlayerCollisionBody } from "@/game/hooks/useSyncLocalPlayerCollisionBody";
import { applyLocalPlayerMovementMode } from "@/game/hooks/useSyncLocalPlayerMovementMode";
import { measurePerf } from "@/game/perf/frame-profiler-instance";

const DEBUG_HANDLE_PLAYER_MOVE_EVENT = false as const satisfies boolean;

function useHandleOnPlayerMovedEvent(): void {
  const debug = useDebug();
  const connectionRef = useGameServerConnectionRef();
  const loading = useGameLoadingState();
  const setLoading = useGameLoadingStateDispatch();
  const uid: string = useUserId()
  // The action only: the store itself changes on every movement broadcast.
  const setPlayerMovement = usePlayerMovementsStore(
    (store) => store.setPlayerMovement,
  );
  const physicsEngine = usePhysicsEngine();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onPlayerMove(playerMoveEvent: PlayerMovementEvent) {
      if (cancel) return;

      if (debug && DEBUG_HANDLE_PLAYER_MOVE_EVENT) {
        console.log("Received player movement event: ", playerMoveEvent);
      }

      if (playerMoveEvent.uid === uid) {
        // Local player: reconcile with server state
        if (!physicsEngine.hasPlayer(uid)) {
          physicsEngine.addPlayer(
            uid,
            playerMoveEvent.position,
            playerMoveEvent.velocity,
          );
          // addPlayer starts at the neutral speed and friction as the
          // default character, walking; pick the stat, the multiplier, the
          // character's collision body and the game mode's movement back up
          applyLocalPlayerSpeedStat(physicsEngine, uid);
          applyLocalPlayerFrictionMultiplier(physicsEngine, uid);
          applyLocalPlayerMovementEffects(physicsEngine, uid);
          applyLocalPlayerCollisionBody(physicsEngine, uid);
          applyLocalPlayerMovementMode(physicsEngine, uid);
        }
        // Stamina is predicted like the velocity: adopt the server's pool
        // and what was left as of the acknowledged input, then replay
        if (playerMoveEvent.max_stamina !== undefined) {
          physicsEngine.setPlayerMaxStamina(uid, playerMoveEvent.max_stamina);
        }
        const serverStamina =
          playerMoveEvent.stamina !== undefined
            ? {
                stamina: playerMoveEvent.stamina,
                exhausted: playerMoveEvent.stamina_exhausted ?? false,
              }
            : undefined;
        measurePerf("physics.reconcile", (): void =>
          physicsEngine.reconcile(
            uid,
            playerMoveEvent.position,
            playerMoveEvent.velocity,
            playerMoveEvent.last_input_sequence,
            serverStamina,
          ),
        );
      }

      // Always update the store (used for remote player rendering and as fallback)
      setPlayerMovement(
        playerMoveEvent.uid,
        playerMoveEvent.server_tick,
        playerMoveEvent.server_timestamp,
        playerMoveEvent.world,
        playerMoveEvent.position,
        playerMoveEvent.velocity,
        playerMoveEvent.last_input_sequence,
        playerMoveEvent.crouching,
        playerMoveEvent.sprinting,
        {
          stamina: playerMoveEvent.stamina,
          max_stamina: playerMoveEvent.max_stamina,
          stamina_exhausted: playerMoveEvent.stamina_exhausted,
        },
        playerMoveEvent.swimming,
      );
    }

    connection.io.on("playerMoved", onPlayerMove);

    const unsubscribe = () => {
      cancel = true;
      connection.io.off("playerMoved", onPlayerMove);
    };
    return unsubscribe;
  }, [
    debug,
    uid,
    loading.spawn,
    setLoading,
    setPlayerMovement,
    physicsEngine,
  ]);
}

export { useHandleOnPlayerMovedEvent, useHandleOnPlayerMovedEvent as default };
