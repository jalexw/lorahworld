"use client";

import { type RefObject, useCallback, useEffect, useState } from "react";
import type { CharacterAnimationActions } from "@/game/character";
import type { PlayerMovementsStoreItem } from "@/stores/usePlayerMovementsStore";
import useDebug from "@/hooks/useDebug";

export interface IUseCharacterAnimationsControllerInputs {
  // Actions interface that allows control over character animations
  actions: RefObject<CharacterAnimationActions<string> | null>;
  // Function to retrieve the current player state, to determine appropriate animation
  usePlayerMovementState: () => PlayerMovementsStoreItem | null;
}

export function useCharacterAnimationsController(
  opts: IUseCharacterAnimationsControllerInputs,
) {
  const debug: boolean = useDebug();
  const playerMovementState: PlayerMovementsStoreItem | null =
    opts.usePlayerMovementState();

  const getDesiredAnimation = useCallback(
    (player: PlayerMovementsStoreItem | null) => {
      if (!player) return "idle";
      if (player.velocity[0] > 0.1 || player.velocity[2] > 0.1) {
        return "walking";
      }
      return "idle";
    },
    [debug],
  );

  const [activeAnimation, setActiveAnimation] = useState<string>(
    getDesiredAnimation(playerMovementState),
  );

  useEffect(() => {
    const actionsRef = opts.actions;
    if (!actionsRef || !actionsRef.current) {
      return;
    }
    const actions = actionsRef.current;
    const desiredAnimation: string = getDesiredAnimation(playerMovementState);
    if (desiredAnimation === activeAnimation) {
      // No change needed
      return;
    } else {
      if (debug) {
        console.log(
          `Switching animation from '${activeAnimation}' to '${desiredAnimation}'`,
        );
      }
    }

    if (!actions.hasAction(desiredAnimation)) {
      console.warn(
        `Desired animation '${desiredAnimation}' not found in actions.`,
      );
      return;
    }
    const action = actions.getAction(desiredAnimation);
    if (!action) {
      console.warn(
        `Action for desired animation '${desiredAnimation}' is undefined.`,
      );
      return;
    }

    if (!action.isRunning() || !action.isScheduled()) {
      action.reset();
      action.play();
    }

    actions.entries().forEach(([action_id, action]) => {
      if (action.isRunning() || action.isScheduled()) {
        if (action_id !== desiredAnimation) {
          action.fadeOut(0.15);
        }
      }
    });

    setActiveAnimation(desiredAnimation);
  }, [activeAnimation, playerMovementState, getDesiredAnimation, opts.actions]);
}

export default useCharacterAnimationsController;
