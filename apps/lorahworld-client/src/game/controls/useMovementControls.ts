"use client";

import { useEffect, useCallback } from "react";
import { usePlayerStore } from "@/stores/usePlayerStore";
import { useSocket } from "@/game/hooks/useSocket";
import useDebug from "@/hooks/useDebug";

const MOVEMENT_SPEED = 5; // units per second

export function useMovementControls() {
  const debug: boolean = useDebug();

  const {
    localPlayer,
    updateLocalPlayerPosition,
    updateLocalPlayerAnimation,
    setLocalPlayerMoving
  } = usePlayerStore();

  const { sendMovement } = useSocket();

  const handleMovement = useCallback((keys: { [key: string]: boolean }, deltaTime: number) => {
    if (!localPlayer) {
      if (debug) {
        console.log("No local player");
      }
      return;
    }

    let velocity: [number, number, number] = [0, 0, 0];
    let isMoving = false;

    // Calculate movement based on keys
    if (keys['w'] || keys['ArrowUp']) {
      velocity[2] -= MOVEMENT_SPEED;
      isMoving = true;
    }
    if (keys['s'] || keys['ArrowDown']) {
      velocity[2] += MOVEMENT_SPEED;
      isMoving = true;
    }
    if (keys['a'] || keys['ArrowLeft']) {
      velocity[0] -= MOVEMENT_SPEED;
      isMoving = true;
    }
    if (keys['d'] || keys['ArrowRight']) {
      velocity[0] += MOVEMENT_SPEED;
      isMoving = true;
    }

    // Update position
    const newPosition: [number, number, number] = [
      localPlayer.position[0] + velocity[0] * deltaTime,
      localPlayer.position[1] + velocity[1] * deltaTime,
      localPlayer.position[2] + velocity[2] * deltaTime,
    ];

    // Determine animation
    const animation = isMoving ? "walking" : "idle";

    // Update local state
    updateLocalPlayerPosition(newPosition);
    updateLocalPlayerAnimation(animation);
    setLocalPlayerMoving(isMoving);

    // Send to server
    if (debug) {
      console.log('Sending movement:', newPosition, velocity, animation);
    }
    sendMovement(newPosition, velocity, animation);
  }, [localPlayer, updateLocalPlayerPosition, updateLocalPlayerAnimation, setLocalPlayerMoving, sendMovement, debug]);

  return { handleMovement };
}

export default useMovementControls;
