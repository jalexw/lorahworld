"use client";

import { type RefObject, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { CharacterAnimationActions } from "@/game/character";
import { getDesiredMovementAnimation } from "@/game/character/CharacterAnimations/getDesiredMovementAnimation";
import {
  locomotionPhaseTime,
  locomotionPlaybackRate,
} from "@/game/character/CharacterAnimations/locomotion-playback";
import type { IPhysicsEngine } from "@lorahworld/common/physics";
import useLocalPlayerCombatStore, {
  type LocalPlayerCombatAction,
} from "@/stores/useLocalPlayerCombatStore";
import useLocalPlayerCrouchStore from "@/stores/useLocalPlayerCrouchStore";
import useLocalPlayerSprintStore from "@/stores/useLocalPlayerSprintStore";

/**
 * The slice of a movement snapshot the animation pick depends on. A player's
 * movement store entry has it; so does a mob's, which is how a mob wearing
 * the character rig walks with the same clips.
 */
export interface ICharacterMovementSnapshot {
  readonly velocity: readonly [number, number, number];
  /** Absent for characters that cannot crouch (mobs). */
  readonly crouching?: boolean;
  /** Absent for characters that cannot sprint (mobs). */
  readonly sprinting?: boolean;
}

export interface IUseCharacterAnimationsControllerInputs {
  // Actions interface that allows control over character animations
  actions: RefObject<CharacterAnimationActions<string> | null>;
  movementRef: RefObject<ICharacterMovementSnapshot | null>;
  /** The player animated; only needed to read the local player's prediction. */
  uid?: string;
  /**
   * When set for the locally-controlled player, the animation follows the
   * predicted velocity instead of waiting on the next server broadcast, and
   * one-shot combat actions (attack swings, spell casts) override the
   * movement animation while they play.
   */
  isLocalPlayer?: boolean;
  physicsEngine?: IPhysicsEngine | null;
}

/** Seconds to crossfade between animation clips */
const ANIMATION_FADE_SECONDS = 0.15;

/** The active one-shot combat action, or null once it has played out. */
function getActiveCombatAction(
  isLocalPlayer: boolean | undefined,
): LocalPlayerCombatAction | null {
  if (!isLocalPlayer) {
    return null;
  }
  const action = useLocalPlayerCombatStore.getState().action;
  if (!action) {
    return null;
  }
  const elapsedMs: number = performance.now() - action.startedAtMs;
  return elapsedMs < action.durationMs ? action : null;
}

export function useCharacterAnimationsController(
  opts: IUseCharacterAnimationsControllerInputs,
) {
  // Which animation was last applied, and on which actions instance: the
  // actions ref is repopulated whenever the mixer is rebuilt, and a fresh
  // instance needs the active animation applied again. For one-shot combat
  // actions the trigger time is tracked too, so re-triggering the same clip
  // (a second swing) restarts it instead of being deduplicated.
  const lastAppliedRef = useRef<{
    actions: CharacterAnimationActions<string>;
    animation: string;
    combatActionStartedAtMs: number | null;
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
      opts.uid !== undefined &&
      opts.physicsEngine.hasPlayer(opts.uid)
    ) {
      velocity = opts.physicsEngine.getVelocity(opts.uid);
    }

    // Crouching and sprinting cannot be read off the velocity, so they come
    // from the input for the controlled character and from the server's
    // broadcast for everyone else
    const crouching: boolean = opts.isLocalPlayer
      ? useLocalPlayerCrouchStore.getState().crouching
      : (opts.movementRef.current?.crouching ?? false);
    const sprinting: boolean = opts.isLocalPlayer
      ? useLocalPlayerSprintStore.getState().sprinting
      : (opts.movementRef.current?.sprinting ?? false);

    const last = lastAppliedRef.current;

    // A playing combat action overrides the velocity-driven movement pick
    const combatAction = getActiveCombatAction(opts.isLocalPlayer);
    const desired: string = combatAction
      ? combatAction.clipId
      : getDesiredMovementAnimation(
          velocity,
          last?.animation,
          crouching,
          sprinting,
        );
    const combatActionStartedAtMs: number | null =
      combatAction?.startedAtMs ?? null;

    if (!actions.hasAction(desired)) {
      console.warn(`Desired animation '${desired}' not found in actions.`);
      return;
    }
    const action = actions.getAction(desired);

    // A locomotion clip's stride keeps pace with the ground the character
    // actually covers, every frame: quickening as they speed up, easing as
    // they slow. Anything else (idle, a jump, a swing) plays as authored.
    const horizontalSpeed: number = velocity
      ? Math.hypot(velocity[0], velocity[2])
      : 0;
    action.timeScale = locomotionPlaybackRate(
      actions.getGroundSpeed(desired),
      horizontalSpeed,
    );

    const freshActions = !last || last.actions !== actions;
    if (
      !freshActions &&
      last.animation === desired &&
      last.combatActionStartedAtMs === combatActionStartedAtMs
    ) {
      return;
    }

    // reset() clears any pending fade-out so the action can be revived after
    // it was previously faded to weight 0 (and rewinds a finished one-shot).
    action.reset();
    // One locomotion clip taking over from another (a walk breaking into a
    // jog, a jog into a sprint) picks up the stride where the outgoing one
    // was, so the legs agree through the crossfade
    if (
      !freshActions &&
      actions.getGroundSpeed(desired) !== undefined &&
      actions.hasAction(last.animation) &&
      actions.getGroundSpeed(last.animation) !== undefined
    ) {
      const outgoing = actions.getAction(last.animation);
      action.time = locomotionPhaseTime(
        outgoing.time,
        outgoing.getClip().duration,
        action.getClip().duration,
      );
    }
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

    lastAppliedRef.current = {
      actions,
      animation: desired,
      combatActionStartedAtMs,
    };
  });
}

export default useCharacterAnimationsController;
