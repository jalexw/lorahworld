"use client";

import { type RefObject, useRef } from "react";
import type { AnimationAction } from "three";
import { useFrame } from "@react-three/fiber";
import type { CharacterAnimationActions } from "@/game/character";
import { getDesiredMovementAnimation } from "@/game/character/CharacterAnimations/getDesiredMovementAnimation";
import {
  locomotionPhaseTime,
  locomotionPlaybackRate,
} from "@/game/character/CharacterAnimations/locomotion-playback";
import {
  pickAnimationLayers,
  type IAnimationLayerPick,
} from "@/game/character/CharacterAnimations/animation-layer-pick";
import type { IPhysicsEngine } from "@lorahworld/common/physics";
import useLocalPlayerCombatStore, {
  type LocalPlayerCombatAction,
} from "@/stores/useLocalPlayerCombatStore";
import useLocalPlayerCrouchStore from "@/stores/useLocalPlayerCrouchStore";
import useLocalPlayerSprintStore from "@/stores/useLocalPlayerSprintStore";
import useLocalPlayerSwimStore from "@/stores/useLocalPlayerSwimStore";
import { CHARACTER_TRANSFORM_FRAME_PRIORITY } from "@/game/frameLoopPriorities";
import { readActiveEmoteClip } from "@/game/emotes/active-emote";
import type { CharacterAnimationClipId } from "@/game/character/CharacterAnimations/CharacterAnimationClipLoaders";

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
  /** Absent for characters that cannot swim (mobs). */
  readonly swimming?: boolean;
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
   * one-shot combat actions (attack swings, spell casts, a bow drawn and
   * loosed) override the movement animation while they play. Any player's
   * emote (see `game/emotes/`) does too, for as long as it plays.
   */
  isLocalPlayer?: boolean;
  physicsEngine?: IPhysicsEngine | null;
}

/** Seconds to crossfade between animation clips */
const ANIMATION_FADE_SECONDS = 0.15;

/** A one-shot playing over the movement clip: a combat action or an emote. */
interface IActiveOneShot {
  clipId: string;
  startedAtMs: number;
  playbackRate: number;
}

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

interface ILastApplied extends IAnimationLayerPick {
  actions: CharacterAnimationActions<string>;
  /** The movement clip last picked, for the walk/run hysteresis. */
  movement: string;
  combatActionStartedAtMs: number | null;
}

/** Start an action from the top: fading in, or at full weight on a fresh mixer. */
function startAction(action: AnimationAction, fresh: boolean): void {
  // reset() clears any pending fade-out so the action can be revived after
  // it was previously faded to weight 0 (and rewinds a finished one-shot).
  action.reset();
  if (fresh) {
    // Nothing is playing yet on this mixer; start at full weight
    action.setEffectiveWeight(1);
  } else {
    action.fadeIn(ANIMATION_FADE_SECONDS);
  }
  action.play();
}

export function useCharacterAnimationsController(
  opts: IUseCharacterAnimationsControllerInputs,
) {
  // Which actions were last applied, and on which actions instance: the
  // actions ref is repopulated whenever the mixer is rebuilt, and a fresh
  // instance needs the active animation applied again. For one-shot combat
  // actions the trigger time is tracked too, so re-triggering the same clip
  // (a second swing) restarts it instead of being deduplicated.
  const lastAppliedRef = useRef<ILastApplied | null>(null);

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
    const swimming: boolean = opts.isLocalPlayer
      ? useLocalPlayerSwimStore.getState().swimming
      : (opts.movementRef.current?.swimming ?? false);

    const last = lastAppliedRef.current;

    // The movement clip always has an opinion (it keeps the legs going under
    // an upper-body action); a playing combat action takes the whole body,
    // or just the upper body for an upper-body clip (a bow held at draw)
    const movement: string = getDesiredMovementAnimation(
      velocity,
      last?.movement,
      crouching,
      sprinting,
      swimming,
    );
    const combatAction = getActiveCombatAction(opts.isLocalPlayer);
    // An emote plays while no combat action does — and a combat action
    // begun after it breaks it off — for the local player and everyone else
    const emote =
      opts.uid === undefined
        ? null
        : readActiveEmoteClip(
            opts.uid,
            { velocity, crouching },
            (clip_id: CharacterAnimationClipId): number | null =>
              actions.hasAction(clip_id)
                ? (actions.getAction(clip_id)?.getClip().duration ?? null)
                : null,
            opts.isLocalPlayer
              ? (useLocalPlayerCombatStore.getState().action?.startedAtMs ?? null)
              : null,
          );
    const oneShot: IActiveOneShot | null =
      combatAction ??
      (emote ? { clipId: emote.clipId, startedAtMs: emote.startedAtMs, playbackRate: 1 } : null);
    const combat: string | null =
      oneShot && actions.hasAction(oneShot.clipId) ? oneShot.clipId : null;
    if (!actions.hasAction(movement)) {
      console.warn(`Desired animation '${movement}' not found in actions.`);
      return;
    }
    const pick: IAnimationLayerPick = pickAnimationLayers(
      movement,
      combat,
      (clip_id: string): boolean => actions.isUpperBodyClip(clip_id),
    );
    const baseAction: AnimationAction | undefined = actions.getActionByKey(
      pick.base,
    );
    const upperAction: AnimationAction | null = pick.upper
      ? actions.getAction(pick.upper)
      : null;
    if (!baseAction) {
      console.warn(`Animation action '${pick.base}' not found.`);
      return;
    }

    // A locomotion clip's stride keeps pace with the ground the character
    // actually covers, every frame: quickening as they speed up, easing as
    // they slow. A one-shot plays at its own rate (a bow's draw stretched to
    // the archer's draw time); anything else (idle, a jump) as authored.
    const horizontalSpeed: number = velocity
      ? Math.hypot(velocity[0], velocity[2])
      : 0;
    const combatRate: number = oneShot?.playbackRate ?? 1;
    baseAction.timeScale =
      pick.baseMovement !== null
        ? locomotionPlaybackRate(
            actions.getGroundSpeed(pick.baseMovement),
            horizontalSpeed,
          )
        : combatRate;
    if (upperAction) {
      upperAction.timeScale = combatRate;
    }

    const combatActionStartedAtMs: number | null =
      oneShot?.startedAtMs ?? null;
    // The actions this frame continues from (null on a fresh mixer)
    const previous: ILastApplied | null =
      last !== null && last.actions === actions ? last : null;
    const fresh: boolean = previous === null;
    const combatRestarted: boolean =
      previous !== null &&
      previous.combatActionStartedAtMs !== combatActionStartedAtMs;
    const restartBase: boolean =
      previous === null ||
      previous.base !== pick.base ||
      (pick.baseMovement === null && combatRestarted);
    const restartUpper: boolean =
      upperAction !== null &&
      (previous === null || previous.upper !== pick.upper || combatRestarted);

    if (restartBase) {
      startAction(baseAction, fresh);
      // One locomotion clip taking over from another (a walk breaking into
      // a jog, a jog into a sprint, a jog handing its legs to a bow draw)
      // picks up the stride where the outgoing one was, so the legs agree
      // through the crossfade
      if (
        previous !== null &&
        pick.baseMovement !== null &&
        previous.baseMovement !== null &&
        actions.getGroundSpeed(pick.baseMovement) !== undefined &&
        actions.getGroundSpeed(previous.baseMovement) !== undefined
      ) {
        const outgoing = actions.getActionByKey(previous.base);
        if (outgoing) {
          baseAction.time = locomotionPhaseTime(
            outgoing.time,
            outgoing.getClip().duration,
            baseAction.getClip().duration,
          );
        }
      }
    }
    if (upperAction && restartUpper) {
      startAction(upperAction, fresh);
    }

    if (restartBase || restartUpper || previous?.upper !== pick.upper) {
      for (const [action_key, other] of actions.allActions()) {
        if (
          action_key !== pick.base &&
          action_key !== pick.upper &&
          (other.isRunning() || other.isScheduled())
        ) {
          other.fadeOut(ANIMATION_FADE_SECONDS);
        }
      }
    }

    lastAppliedRef.current = {
      actions,
      movement,
      ...pick,
      combatActionStartedAtMs,
    };
    // In step with the mixer (see useCharacterAnimations), so the two keep
    // the order they are called in
  }, CHARACTER_TRANSFORM_FRAME_PRIORITY);
}

export default useCharacterAnimationsController;
