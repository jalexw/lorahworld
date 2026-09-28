"use client";

import type { AnimationAction } from "three";
import CharacterAnimationClipsStore from "./CharacterAnimationClipsStore";
import CharacterAnimationMixer from "./CharacterAnimationMixer";
import createCharacterActionFromClipConfig from "./createCharacterActionFromClipConfig";
import { DEFAULT_RIG_STYLE_ID, type RigStyleId } from "@lorahworld/common/player";
import {
  isLowerBodyTrackName,
  isUpperBodyClipConfig,
  lowerBodyActionKey,
} from "./animation-layers";

export class CharacterAnimationActions<TClipNames extends string> {
  private actions: Map<TClipNames, AnimationAction>;
  /** Clip ids whose config opts out of the held item carry pose. */
  private clipsWithoutCarryPose: Set<TClipNames>;
  /** Each locomotion clip's `groundSpeed` (see AnimationClipConfig). */
  private groundSpeeds: Map<TClipNames, number>;
  /** Clip ids that play over the movement clip's legs (`upperBody`). */
  private upperBodyClips: Set<TClipNames>;
  /**
   * The lower-body variant of every full-body clip (just its leg tracks and
   * the torso's bob), which plays under an upper-body clip — see
   * `animation-layers.ts`.
   */
  private lowerBodyActions: Map<TClipNames, AnimationAction>;

  /**
   * @param rigStyle - the rig style the animated character is drawn on, so
   *   the clips built for that rig's proportions are the ones played.
   */
  public constructor(
    mixer: CharacterAnimationMixer,
    clipsStore: CharacterAnimationClipsStore<TClipNames>,
    rigStyle: RigStyleId = DEFAULT_RIG_STYLE_ID,
  ) {
    this.actions = new Map();
    this.clipsWithoutCarryPose = new Set();
    this.groundSpeeds = new Map();
    this.upperBodyClips = new Set();
    this.lowerBodyActions = new Map();
    for (const clipConfig of clipsStore.listClipConfigs(rigStyle)) {
      this.actions.set(clipConfig.id, createCharacterActionFromClipConfig(mixer, clipConfig))
      if (isUpperBodyClipConfig(clipConfig)) {
        this.upperBodyClips.add(clipConfig.id);
      } else {
        this.lowerBodyActions.set(
          clipConfig.id,
          createCharacterActionFromClipConfig(mixer, clipConfig, {
            name: lowerBodyActionKey(clipConfig.id),
            trackFilter: isLowerBodyTrackName,
          }),
        );
      }
      if (clipConfig.carriesHeldItem === false) {
        this.clipsWithoutCarryPose.add(clipConfig.id);
      }
      if (clipConfig.groundSpeed !== undefined) {
        this.groundSpeeds.set(clipConfig.id, clipConfig.groundSpeed);
      }
    }
  }

  /**
   * The ground speed a locomotion clip is drawn for, or undefined for a
   * clip that is not one (see `AnimationClipConfig.groundSpeed`).
   */
  public getGroundSpeed(action_id: TClipNames): number | undefined {
    return this.groundSpeeds.get(action_id);
  }

  /** Whether a clip plays over the movement clip's legs (see `upperBody`). */
  public isUpperBodyClip(action_id: TClipNames): boolean {
    return this.upperBodyClips.has(action_id);
  }

  /**
   * The lower-body variant of a full-body clip, which plays under an
   * upper-body clip; throws for an upper-body clip (it has none).
   */
  public getLowerBodyAction(action_id: TClipNames): AnimationAction {
    const action = this.lowerBodyActions.get(action_id);
    if (!action) {
      throw new Error(`No lower-body action for clip: '${action_id}'`);
    }
    return action;
  }

  /**
   * Every action the mixer may be playing, keyed as the controller keys
   * them: full clips by their id, lower-body variants by
   * `lowerBodyActionKey(id)`.
   */
  public *allActions(): Generator<[string, AnimationAction]> {
    yield* this.actions.entries();
    for (const [clip_id, action] of this.lowerBodyActions) {
      yield [lowerBodyActionKey(clip_id), action];
    }
  }

  /** The action behind a key of {@link allActions}, if there is one. */
  public getActionByKey(key: string): AnimationAction | undefined {
    for (const [action_key, action] of this.allActions()) {
      if (action_key === key) {
        return action;
      }
    }
    return undefined;
  }

  /**
   * How much of what the mixer is currently blending keeps the held item's
   * carry pose (`AnimationClipConfig.carriesHeldItem`): 1 while only
   * carrying clips play, 0 while only opted-out ones do, in between across
   * a crossfade — and 1 when nothing plays at all. Read after the mixer's
   * update so the fade weights are this frame's. Lower-body variants never
   * touch the arms, so they have no say.
   */
  public getHeldItemCarryWeight(): number {
    let total: number = 0;
    let carrying: number = 0;
    for (const [action_id, action] of this.actions) {
      // Only actions the mixer is blending: playing, scheduled, or a
      // finished one-shot holding its last pose (paused) — a faded-out
      // action is disabled, a never-played one is none of these.
      if (
        !action.enabled ||
        !(action.isRunning() || action.isScheduled() || action.paused)
      ) {
        continue;
      }
      const weight: number = action.getEffectiveWeight();
      total += weight;
      if (!this.clipsWithoutCarryPose.has(action_id)) {
        carrying += weight;
      }
    }
    if (total <= 0) {
      return 1;
    }
    return Math.min(1, Math.max(0, carrying / total));
  }

  public getAction(action_id: TClipNames): AnimationAction {
    function onActionNotFound(): never {
      throw new Error(`Action not found with ID: '${action_id}'`)
    }
    if (!this.actions.has(action_id)) {
      onActionNotFound();
    }
    const action = this.actions.get(action_id);
    if (!action) {
      onActionNotFound();
    }
    return action;
  }

  public listActions(): readonly AnimationAction[] {
    return [...this.actions.values()]
  }

  public [Symbol.iterator](): Iterator<AnimationAction> {
    return this.listActions()[Symbol.iterator]()
  }

  public hasAction(action_id: TClipNames): boolean {
    return this.actions.has(action_id);
  }

  public entries(): MapIterator<[TClipNames, AnimationAction]> {
    return this.actions.entries();
  }
}

export default CharacterAnimationActions;
