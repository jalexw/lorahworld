"use client";

import { useCallback } from "react";
import useSendPlayerInputs, {
  type SimplifiedControlInputs,
} from "@/game/hooks/useSendPlayerInputs";
import { useGameLoadingStateRef } from "@/hooks/useGameLoadingState";
import type { MovementIntent } from "@/game/controls/movement-intent";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useCameraOrientationStore from "@/stores/useCameraOrientationStore";
import useLocalPlayerCrouchStore from "@/stores/useLocalPlayerCrouchStore";
import useLocalPlayerSprintStore from "@/stores/useLocalPlayerSprintStore";
import useLocalPlayerSwimStore from "@/stores/useLocalPlayerSwimStore";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";

export function useMovementControls() {
  const uid = useActiveUserUid();
  // Read when a frame moves the player, never subscribed: the scene calls
  // this, and a re-render there re-renders the whole world (the loading
  // screen lifting flips a flag just as the arrival into the world starts)
  const loadingRef = useGameLoadingStateRef();
  const physicsEngine = usePhysicsEngine();

  const sendMovement = useSendPlayerInputs();

  const handleMovement = useCallback(
    (intent: MovementIntent, deltaTime: number) => {
      const loading = loadingRef.current;
      if (!loading.join || !loading.spawn || !loading.characterController) {
        return;
      }

      const inputs: SimplifiedControlInputs = {
        uid,
        moveBackward: intent.backward,
        moveLeft: intent.left,
        moveRight: intent.right,
        moveForward: intent.forward,
        jump: intent.jump,
        crouch: intent.crouch,
        sprint: intent.sprint,
        // Movement is applied relative to the look heading, by the server
        // and the local prediction alike — turned by the stick's own heading
        // when the touch controls steer (see movement-intent.ts), so the
        // character walks exactly where the thumb points
        cameraYaw: useCameraOrientationStore.getState().yaw + intent.headingOffset,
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
          physicsEngine.hasPlayer(uid)
            ? physicsEngine.isPlayerCrouching(uid) ||
                // Holding the key crouches at once — unless swimming, when
                // it dives instead
                (intent.crouch && !physicsEngine.isPlayerSwimming(uid))
            : intent.crouch,
        );

      // ...and runs for as long as the predicted sprint does: holding Shift
      // only sprints while there is stamina to pay for it
      useLocalPlayerSprintStore
        .getState()
        .setSprinting(
          physicsEngine.hasPlayer(uid) && physicsEngine.isPlayerSprinting(uid),
        );

      // ...and swims for as long as the prediction does: afloat in water too
      // deep to stand in, where the crouch key dives rather than crouches
      useLocalPlayerSwimStore
        .getState()
        .setSwimming(
          physicsEngine.hasPlayer(uid) && physicsEngine.isPlayerSwimming(uid),
        );
    },
    [sendMovement, loadingRef, uid, physicsEngine],
  );

  return { handleMovement };
}

export default useMovementControls;
