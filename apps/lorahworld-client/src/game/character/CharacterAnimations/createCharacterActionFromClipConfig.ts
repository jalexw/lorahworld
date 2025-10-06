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
  return action;
}


export { createCharacterActionFromClipConfig, createCharacterActionFromClipConfig as default }
