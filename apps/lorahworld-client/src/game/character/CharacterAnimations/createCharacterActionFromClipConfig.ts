"use client";

import { type AnimationAction, type AnimationClip, LoopRepeat, LoopOnce } from "three";
import type { AnimationClipConfig } from "./AnimationClipConfig";
import type CharacterAnimationMixer from "./CharacterAnimationMixer";
import CharacterClipFactory from "./CharacterClipFactory";

function createCharacterActionFromClipConfig<TName extends string>(mixer: CharacterAnimationMixer, clipConfig: AnimationClipConfig<TName>): AnimationAction {
  function toClip(config: AnimationClipConfig<TName>): AnimationClip {
    return CharacterClipFactory.createClip(config)
  }
  const clip: AnimationClip = toClip(clipConfig);
  const action: AnimationAction = mixer.clipAction(clip)
  action.setLoop(
    clipConfig.loop ? LoopRepeat : LoopOnce,
    Infinity
  )
  // One-shot clips (attack swings, spell casts) hold their final pose while
  // the controller crossfades back to a movement clip, instead of snapping
  // to the rig's rest pose the moment they finish.
  action.clampWhenFinished = !clipConfig.loop;
  return action;
}


export { createCharacterActionFromClipConfig, createCharacterActionFromClipConfig as default }
