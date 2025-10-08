"use client";

import { useEffect, useCallback } from "react";
import { usePlayerStore } from "@/stores/usePlayerStore";
import useDebug from "@/hooks/useDebug";
import useUsername from "@/hooks/useUsername";
import useSendPlayerInputs, {
  type SimplifiedControlInputs,
} from "@/game/hooks/useSendPlayerInputs";

const MOVEMENT_SPEED = 5; // units per second

export function useMovementControls() {
  const debug: boolean = useDebug();
  const username = useUsername();

  const {
    localPlayer,
    updateLocalPlayerPosition,
    updateLocalPlayerAnimation,
    setLocalPlayerMoving,
  } = usePlayerStore();

  const sendMovement = useSendPlayerInputs();

  const handleMovement = useCallback(
    (keys: { [key: string]: boolean }, deltaTime: number) => {
      if (!localPlayer) {
        if (debug) {
          console.log("No local player");
        }
        return;
      }

      let isMoving = false;
      let MoveUp: boolean = false;
      let MoveLeft: boolean = false;
      let MoveRight: boolean = false;
      let MoveDown: boolean = false;

      // Calculate movement based on keys
      if (keys["w"] || keys["ArrowUp"]) {
        MoveUp = true;
        isMoving = true;
      }
      if (keys["s"] || keys["ArrowDown"]) {
        MoveDown = true;
        isMoving = true;
      }
      if (keys["a"] || keys["ArrowLeft"]) {
        MoveLeft = true;
        isMoving = true;
      }
      if (keys["d"] || keys["ArrowRight"]) {
        isMoving = true;
        MoveRight = true;
      }

      const inputs: SimplifiedControlInputs = {
        moveBackward: MoveDown,
        moveLeft: MoveLeft,
        moveRight: MoveRight,
        moveForward: MoveUp,
        jump: false,
      };

      // Calculate velocity based on movement
      // const velocity: [number, number, number] = localPlayer.velocity;
      // if (MoveLeft) velocity[0] -= MOVEMENT_SPEED;
      // if (MoveRight) velocity[0] += MOVEMENT_SPEED;
      // if (MoveUp) velocity[2] -= MOVEMENT_SPEED;
      // if (MoveDown) velocity[2] += MOVEMENT_SPEED;

      // // Update position for client-side prediction
      // const newPosition: [number, number, number] = [
      //   localPlayer.position[0] + velocity[0] * deltaTime,
      //   localPlayer.position[1] + velocity[1] * deltaTime,
      //   localPlayer.position[2] + velocity[2] * deltaTime,
      // ];

      // Determine animation
      const animation = isMoving ? "walking" : "idle";

      // Update local state with client-side prediction
      // updateLocalPlayerPosition(newPosition);
      updateLocalPlayerAnimation(animation);
      setLocalPlayerMoving(isMoving);

      // Send to server
      // if (debug) {
      //   console.log('Sending movement:', inputs);
      // }
      sendMovement(inputs);
    },
    [
      localPlayer,
      updateLocalPlayerPosition,
      updateLocalPlayerAnimation,
      setLocalPlayerMoving,
      sendMovement,
      debug,
      username,
    ],
  );

  return { handleMovement };
}

export default useMovementControls;
