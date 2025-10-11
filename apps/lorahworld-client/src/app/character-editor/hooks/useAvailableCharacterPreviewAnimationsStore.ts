"use client";

import type { CharacterAnimationClipId, CharacterAnimationClipsStore } from "@/game/character";
import { create } from "zustand";

export interface IUseAvailableCharacterPreviewAnimations {
  clips: CharacterAnimationClipsStore<CharacterAnimationClipId> | null;
  setClips: (clipsStore: CharacterAnimationClipsStore<CharacterAnimationClipId>) => void;
}

const useAvailableCharacterPreviewAnimationsStore = create<IUseAvailableCharacterPreviewAnimations>((set) => ({
  clips: null,
  setClips: (newClipsStore: CharacterAnimationClipsStore<CharacterAnimationClipId>) => set({ clips: newClipsStore })
}))

export default useAvailableCharacterPreviewAnimationsStore;

export function useAvailableCharacterPreviewAnimations(): CharacterAnimationClipsStore<CharacterAnimationClipId> | null {
  const { clips } = useAvailableCharacterPreviewAnimationsStore()
  return clips;
}

export function useSetAvailableCharacterPreviewAnimations(): (clipsStore: CharacterAnimationClipsStore<CharacterAnimationClipId>) => void {
  const { setClips } = useAvailableCharacterPreviewAnimationsStore()
  return setClips;
}
