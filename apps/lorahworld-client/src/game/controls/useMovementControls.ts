"use client";

import { useEffect, useCallback } from "react";
import { usePlayerStore } from "@/stores/usePlayerStore";
import { useSocket } from "@/game/hooks/useSocket";
import useDebug from "@/hooks/useDebug";
import { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import useUsername from "@/hooks/useUsername";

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

  const { sendMovement, socket_id } = useSocket();

  const handleMovement = useCallback(
    (keys: { [key: string]: boolean }, deltaTime: number) => {
      if (!localPlayer) {
        if (debug) {
          console.log("No local player");
        }
        return;
      }

      if (!socket_id) {
        if (debug) {
          console.log("No socket connected to send inputs on");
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

      const inputs: ClientControlsInput = {
        type: "input",
        username,
        timestamp: Date.now(),
        moveBackward: MoveDown,
        moveLeft: MoveLeft,
        moveRight: MoveRight,
        moveForward: MoveUp,
        socket_id,
        jump: false,
      };

      // // Update position
      // const newPosition: [number, number, number] = [
      //   localPlayer.position[0] + velocity[0] * deltaTime,
      //   localPlayer.position[1] + velocity[1] * deltaTime,
      //   localPlayer.position[2] + velocity[2] * deltaTime,
      // ];

      // Determine animation
      const animation = isMoving ? "walking" : "idle";

      // Update local state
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
    ],
  );

  return { handleMovement };
}

export default useMovementControls;
