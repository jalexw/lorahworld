"use client";

import { useCallback } from "react";
import useDebug from "@/hooks/useDebug";
import useSendPlayerInputs, {
  type SimplifiedControlInputs,
} from "@/game/hooks/useSendPlayerInputs";
import useGameLoadingState from "@/hooks/useGameLoadingState";
import type { KeyboardState } from "@/game/controls/useKeyboardInput";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useLocalPlayerCrouchStore from "@/stores/useLocalPlayerCrouchStore";
import useLocalPlayerSprintStore from "@/stores/useLocalPlayerSprintStore";
import { isSprintingInput } from "@lorahworld/common/physics";

export function useMovementControls() {
  const debug: boolean = useDebug();
  const uid = useActiveUserUid();
  const loading = useGameLoadingState();

  // const { updateLocalPlayerAnimation, setLocalPlayerMoving } = usePlayerStore();

  const sendMovement = useSendPlayerInputs();

  const handleMovement = useCallback(
    (keys: KeyboardState, deltaTime: number) => {
      if (!loading.join || !loading.spawn || !loading.characterController) {
        return;
      }

      let isMoving = false;
      let MoveUp: boolean = false;
      let MoveLeft: boolean = false;
      let MoveRight: boolean = false;
      let MoveDown: boolean = false;
      let Jump: boolean = false;
      let Crouch: boolean = false;
      let Sprint: boolean = false;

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
      if (keys[" "] || keys["Space"]) {
        isMoving = true;
        Jump = true;
      }
      // Crouch is held, not toggled: either Control key or C
      if (
        keys["control"] ||
        keys["ControlLeft"] ||
        keys["ControlRight"] ||
        keys["c"]
      ) {
        Crouch = true;
      }

      // Sprint is held too: either Shift key
      if (keys["shift"] || keys["ShiftLeft"] || keys["ShiftRight"]) {
        Sprint = true;
      }

      const inputs: SimplifiedControlInputs = {
        uid,
        moveBackward: MoveDown,
        moveLeft: MoveLeft,
        moveRight: MoveRight,
        moveForward: MoveUp,
        jump: Jump,
        crouch: Crouch,
        sprint: Sprint,
        // Movement is applied relative to the mouse-look heading, by the
        // server and the local prediction alike
        cameraYaw: useCameraOrientationStore.getState().yaw,
      };

      // The character this client controls animates from its own input rather
      // than waiting for the server to echo the crouch / sprint back
      useLocalPlayerCrouchStore.getState().setCrouching(Crouch);
      useLocalPlayerSprintStore.getState().setSprinting(isSprintingInput(inputs));

      // Send to server
      sendMovement(inputs, deltaTime);
    },
    [sendMovement, debug, loading, uid],
  );

  return { handleMovement };
}

export default useMovementControls;
