"use client";

import {
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CharacterAnimationActions } from "@/game/character";
import type { PlayerMovementsStoreItem } from "@/stores/usePlayerMovementsStore";
import useDebug from "@/hooks/useDebug";
import useWatchPlayerMovement from "@/game/hooks/useWatchPlayerMovement";

export interface IUseCharacterAnimationsControllerInputs {
  // Actions interface that allows control over character animations
  actions: RefObject<CharacterAnimationActions<string> | null>;
  movementRef: RefObject<PlayerMovementsStoreItem | null>;
  username: string;
}

export function useCharacterAnimationsController(
  opts: IUseCharacterAnimationsControllerInputs,
) {
  const debug: boolean = useDebug();

  const getDesiredAnimation = useCallback(
    (movement: PlayerMovementsStoreItem | null) => {
      if (!movement) return "idle";
      if (movement.velocity[0] > 0.1 || movement.velocity[2] > 0.1) {
        return "walking";
      }
      return "idle";
    },
    [debug],
  );

  const [activeAnimation, setActiveAnimation] = useState<string>(
    getDesiredAnimation(opts.movementRef.current),
  );

  const [desiredAnimation, setDesiredAnimation] = useState<string>(
    getDesiredAnimation(opts.movementRef.current),
  );

  function useApplyDesiredAnimation(): void {
    useEffect(() => {
      if (!opts.actions || !opts.actions.current) {
        return;
      }
      const actions = opts.actions.current;
      if (desiredAnimation === activeAnimation) {
        // desired animation is already active
        return;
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
    }, [desiredAnimation, setActiveAnimation, opts.actions]);
  } // end of useApplyDesiredAnimation()
  useApplyDesiredAnimation();

  const updateDesiredAnimation = useCallback(
    (movementData: PlayerMovementsStoreItem | null): void => {
      const desired = getDesiredAnimation(movementData);
      if (desiredAnimation !== desired) {
        setDesiredAnimation(desired);
      }
    },
    [getDesiredAnimation, setDesiredAnimation],
  );

  useWatchPlayerMovement(opts.username, updateDesiredAnimation);

  return;
}

export default useCharacterAnimationsController;
