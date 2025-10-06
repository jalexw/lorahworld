"use client";

import type { AnimationAction } from "three";
import CharacterAnimationClipsStore from "./CharacterAnimationClipsStore";
import CharacterAnimationMixer from "./CharacterAnimationMixer";
import createCharacterActionFromClipConfig from "./createCharacterActionFromClipConfig";

export class CharacterAnimationActions<TClipNames extends string> {
  private actions: Map<TClipNames, AnimationAction>;

  public constructor(mixer: CharacterAnimationMixer, clipsStore: CharacterAnimationClipsStore<TClipNames>) {
    this.actions = new Map();
    for (const clipConfig of clipsStore) {
      this.actions.set(clipConfig.id, createCharacterActionFromClipConfig(mixer, clipConfig))
    }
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
