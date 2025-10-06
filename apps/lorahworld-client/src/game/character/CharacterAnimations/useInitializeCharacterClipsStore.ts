"use client";

import { useMemo } from "react";
import CharacterAnimationClipsStore from "./CharacterAnimationClipsStore";
import type { AnimationClipConfig } from "./AnimationClipConfig";

function useInitializeCharacterClipsStore<TClipNames extends string>(clips: readonly AnimationClipConfig<TClipNames>[]) {
  return useMemo((): CharacterAnimationClipsStore<TClipNames> => {
    return new CharacterAnimationClipsStore<TClipNames>(clips)
  }, [clips])
}

export { useInitializeCharacterClipsStore, useInitializeCharacterClipsStore as default };
