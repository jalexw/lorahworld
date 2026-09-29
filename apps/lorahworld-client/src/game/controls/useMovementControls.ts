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
import usePhysicsEngine from "@/hooks/usePhysicsEngine";

export function useMovementControls() {
  const debug: boolean = useDebug();
  const uid = useActiveUserUid();
  const loading = useGameLoadingState();
  const physicsEngine = usePhysicsEngine();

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

      // Send to server (this also runs the prediction's fixed steps)
      sendMovement(inputs, deltaTime);

      // The character this client controls animates from its own input rather
      // than waiting for the server to echo the crouch back — and stays down
      // for as long as the prediction does: under a ceiling too low to stand
      // up in, letting go of crouch keeps the player crouched
      useLocalPlayerCrouchStore
        .getState()
        .setCrouching(
          Crouch ||
            (physicsEngine.hasPlayer(uid) &&
              physicsEngine.isPlayerCrouching(uid)),
        );

      // ...and runs for as long as the predicted sprint does: holding Shift
      // only sprints while there is stamina to pay for it
      useLocalPlayerSprintStore
        .getState()
        .setSprinting(
          physicsEngine.hasPlayer(uid) && physicsEngine.isPlayerSprinting(uid),
        );
    },
    [sendMovement, debug, loading, uid, physicsEngine],
  );

  return { handleMovement };
}

export default useMovementControls;
