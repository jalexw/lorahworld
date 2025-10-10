"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import type { CharacterAnimationActions } from "@/game/character";
import type { PlayerState } from "@/stores/usePlayerStore";
import useDebug from "@/hooks/useDebug";

export interface IUseCharacterAnimationsControllerInputs {
  actions: RefObject<CharacterAnimationActions<string> | null>;
  usePlayerState: () => PlayerState | null
}

export function useCharacterAnimationsController(opts: IUseCharacterAnimationsControllerInputs) {
  const debug: boolean = useDebug();
  const { usePlayerState } = opts;
  const playerState: PlayerState | null = usePlayerState();

  const getDesiredAnimation = useCallback((player: PlayerState | null) => {
    if (!player) return "idle";
    if (player.isMoving || player.velocity[0] !== 0 || player.velocity[2] !== 0) {
      if (debug) {
        console.log("Player is moving, desired animation: 'walking'");
      }
      return "walking";
    }
    return "idle";
  }, [debug])

  const [activeAnimation, setActiveAnimation] = useState<string>(getDesiredAnimation(playerState));
  
  useEffect(() => {
    const actionsRef = opts.actions;;
    if (!actionsRef || !actionsRef.current) {
      return
    }
    const actions = actionsRef.current;
    const desiredAnimation: string = getDesiredAnimation(playerState);
    if (desiredAnimation === activeAnimation) {
      if (debug) {
        console.log(`Desired animation '${desiredAnimation}' is already active!`);
      }
      // No change needed
      return;
    } else {
      if (debug) {
        console.log(`Switching animation from '${activeAnimation}' to '${desiredAnimation}'`);
      }
    }

    if (!actions.hasAction(desiredAnimation)) {
      console.warn(`Desired animation '${desiredAnimation}' not found in actions.`);
      return;
    }
    const action = actions.getAction(desiredAnimation);
    if (!action) {
      console.warn(`Action for desired animation '${desiredAnimation}' is undefined.`);
      return;
    }

    if (!action.isRunning() || !action.isScheduled()) {
      action.reset();
      action.play();
    }

    actions.entries().forEach(([action_id, action]) => {
      if (action.isRunning() || action.isScheduled()) {
        if (action_id !== desiredAnimation) {
          action.fadeOut(0.15)
        }
      }
    })

    setActiveAnimation(desiredAnimation);
  }, [activeAnimation, playerState, getDesiredAnimation, opts.actions])
}

export default useCharacterAnimationsController;