"use client";

import type { AnimationClipConfig } from "./AnimationClipConfig";
import CHARACTER_ANIMATION_CLIP_LOADERS, { type CharacterAnimationClipId } from "./CharacterAnimationClipLoaders";
import CharacterAnimationClipsStore from "./CharacterAnimationClipsStore";

async function loadAllCharacterAnimationClips(): Promise<CharacterAnimationClipsStore<CharacterAnimationClipId>> {
  const loaders = Object.values(CHARACTER_ANIMATION_CLIP_LOADERS);
  const allClipPromises: readonly Promise<AnimationClipConfig<CharacterAnimationClipId>>[] = loaders.map(
    async (loader): Promise<AnimationClipConfig<CharacterAnimationClipId>> => await loader()
  )
  const allClips: readonly AnimationClipConfig<CharacterAnimationClipId>[] = [...await Promise.all(allClipPromises)]
  return new CharacterAnimationClipsStore(allClips);
}


export { loadAllCharacterAnimationClips, loadAllCharacterAnimationClips as default };
