"use client";

import { type RefObject, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { CharacterAnimationActions } from "@/game/character";
import { getDesiredMovementAnimation } from "@/game/character/CharacterAnimations/getDesiredMovementAnimation";
import type { PlayerMovementsStoreItem } from "@/stores/usePlayerMovementsStore";
import type { IPhysicsEngine } from "@lorahworld/common/physics";

export interface IUseCharacterAnimationsControllerInputs {
  // Actions interface that allows control over character animations
  actions: RefObject<CharacterAnimationActions<string> | null>;
  movementRef: RefObject<PlayerMovementsStoreItem | null>;
  uid: string;
  /**
   * When set for the locally-controlled player, the animation follows the
   * predicted velocity instead of waiting on the next server broadcast.
   */
  isLocalPlayer?: boolean;
  physicsEngine?: IPhysicsEngine | null;
}

/** Seconds to crossfade between animation clips */
const ANIMATION_FADE_SECONDS = 0.15;

export function useCharacterAnimationsController(
  opts: IUseCharacterAnimationsControllerInputs,
) {
  // Which animation was last applied, and on which actions instance: the
  // actions ref is repopulated whenever the mixer is rebuilt, and a fresh
  // instance needs the active animation applied again.
  const lastAppliedRef = useRef<{
    actions: CharacterAnimationActions<string>;
    animation: string;
  } | null>(null);

  useFrame(() => {
    const actions = opts.actions.current;
    if (!actions) {
      lastAppliedRef.current = null;
      return;
    }

    let velocity: readonly [number, number, number] | null =
      opts.movementRef.current?.velocity ?? null;
    if (
      opts.isLocalPlayer &&
      opts.physicsEngine &&
      opts.physicsEngine.hasPlayer(opts.uid)
    ) {
      velocity = opts.physicsEngine.getVelocity(opts.uid);
    }

    const last = lastAppliedRef.current;
    const desired = getDesiredMovementAnimation(velocity, last?.animation);
    const freshActions = !last || last.actions !== actions;
    if (!freshActions && last.animation === desired) {
      return;
    }

    if (!actions.hasAction(desired)) {
      console.warn(`Desired animation '${desired}' not found in actions.`);
      return;
    }
    const action = actions.getAction(desired);

    // reset() clears any pending fade-out so the action can be revived after
    // it was previously faded to weight 0.
    action.reset();
    if (freshActions) {
      // Nothing is playing yet on this mixer; start at full weight
      action.setEffectiveWeight(1);
    } else {
      action.fadeIn(ANIMATION_FADE_SECONDS);
    }
    action.play();

    for (const [action_id, other] of actions.entries()) {
      if (action_id !== desired && (other.isRunning() || other.isScheduled())) {
        other.fadeOut(ANIMATION_FADE_SECONDS);
      }
    }

    lastAppliedRef.current = { actions, animation: desired };
  });
}

export default useCharacterAnimationsController;
