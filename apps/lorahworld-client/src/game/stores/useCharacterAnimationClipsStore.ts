"use client";

import type { CharacterAnimationClipId, CharacterAnimationClipsStore } from "@/game/character";
import { create } from "zustand";

export interface ICharacterAnimationClipsStore {
  clips: CharacterAnimationClipsStore<CharacterAnimationClipId> | null;
  setClips: (clipsStore: CharacterAnimationClipsStore<CharacterAnimationClipId>) => void;
}

const useCharacterAnimationClipsStore = create<ICharacterAnimationClipsStore>((set) => ({
  clips: null,
  setClips: (newClipsStore: CharacterAnimationClipsStore<CharacterAnimationClipId>) => set({ clips: newClipsStore })
}))

export default useCharacterAnimationClipsStore;

export function useCharacterAnimationClips(): CharacterAnimationClipsStore<CharacterAnimationClipId> | null {
  const { clips } = useCharacterAnimationClipsStore()
  return clips;
}

export function useSetCharacterAnimationClips(): (clipsStore: CharacterAnimationClipsStore<CharacterAnimationClipId>) => void {
  const { setClips } = useCharacterAnimationClipsStore()
  return setClips;
}
