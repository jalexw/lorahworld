"use client";

import { type AnimationAction, type AnimationClip, LoopRepeat, LoopOnce } from "three";
import type { AnimationClipConfig } from "./AnimationClipConfig";
import type CharacterAnimationMixer from "./CharacterAnimationMixer";
import createClipFromClipConfig from "./createClipFromClipConfig";

function createCharacterActionFromClipConfig(mixer: CharacterAnimationMixer, clipConfig: AnimationClipConfig): AnimationAction {
  const clip: AnimationClip = createClipFromClipConfig(clipConfig);
  const action: AnimationAction = mixer.clipAction(clip)
  action.setLoop(
    clipConfig.loop ? LoopRepeat : LoopOnce,
    Infinity
  )
  return action;
}


export { createCharacterActionFromClipConfig, createCharacterActionFromClipConfig as default }
