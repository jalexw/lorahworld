"use client";

import {
  type CharacterAnimationActions,
  type CharacterAnimationClipId,
  useCharacterAnimations,
} from "@/game/character";
import { type RefObject, useDeferredValue, useEffect } from "react";
import type { Group } from "three";
import useActivePreviewAnimation from "./useActivePreviewAnimation";
import { usePreviewAnimationPlayback } from "./useReplayPreviewAnimation";
import useDebug from "@/hooks/useDebug";
import useCharacterEditorConfig from "./useCharacterEditorConfig";

/**
 * Plays the editor's selected preview clip on the character rig. Returns the
 * animation's held item carry weight (see `useCharacterAnimations`) so the
 * preview's `CharacterModel` drops the carry pose for one-shot clips the
 * way the game does.
 */
export default function useApplyCharacterPreviewAnimation(
  character: RefObject<Group | null>,
): RefObject<number> {
  // The preview plays the clips built for the rig style being edited
  const config = useCharacterEditorConfig();
  const characterAnimations = useCharacterAnimations<CharacterAnimationClipId>(
    character,
    config,
  );
  const actionsRef = characterAnimations.actions;
  const activePreviewAnimation = useActivePreviewAnimation();
  const action_id: CharacterAnimationClipId | null = useDeferredValue(
    activePreviewAnimation,
  );
  // Changes on every selection *and* on every replay, so re-playing a one-shot
  // clip that already clamped on its last pose restarts it.
  const activePlayback: number = usePreviewAnimationPlayback();
  const playback: number = useDeferredValue(activePlayback);
  const debug: boolean = useDebug();

  useEffect(() => {
    const actions: CharacterAnimationActions<CharacterAnimationClipId> | null =
      actionsRef.current;

    if (debug) {
      if (actions) {
        console.log(
          "[useApplyCharacterPreviewAnimation] Playing animation: ",
          action_id,
        );
      } else {
        console.warn(
          "[useApplyCharacterPreviewAnimation] Animation actions not ready...",
        );
      }
    }

    if (
      actions &&
      typeof action_id === "string" &&
      actions.hasAction(action_id)
    ) {
      const action = actions.getAction(action_id);
      if (debug) {
        console.log(
          "[useApplyCharacterPreviewAnimation] Playing animation: ",
          action_id,
        );
      }
      action.reset();
      action.play();
    }

    // fade out any other playing actions
    if (actions) {
      for (const [id, action] of actions.entries()) {
        if (!id || typeof id !== "string") {
          throw new TypeError(
            "Failed to load action ID to disable clip animation for!",
          );
        }
        if (id === action_id) {
          // this action should not be disabled, it's supposed to be running!
          continue;
        }
        if (action.isRunning() || action.isScheduled()) {
          action.fadeOut(0.2);
        }
      }
    }
  }, [action_id, playback, actionsRef, debug]);

  return characterAnimations.heldItemCarryWeight;
}
