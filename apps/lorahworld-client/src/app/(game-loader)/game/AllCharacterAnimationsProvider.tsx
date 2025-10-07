"use client";

import CharacterAnimationClipsStoreContext from "@/contexts/CharacterAnimationClipsStoreContext";
import type { CharacterAnimationClipId, CharacterAnimationClipsStore } from "@/game/character";
import { type PropsWithChildren, type FC, type ReactElement, use, useEffect, useMemo } from "react";
import { useLoadAllAnimations } from "@/game/character/CharacterAnimations";
import useGameLoadingState, { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";

export interface IAllCharacterAnimationsProviderProps extends PropsWithChildren {
  allAnimationsPromise: Promise<CharacterAnimationClipsStore<CharacterAnimationClipId>>;
}


export default function AllCharacterAnimationsProvider(
  { children, allAnimationsPromise }: IAllCharacterAnimationsProviderProps
): ReactElement {
  const clipsStore: CharacterAnimationClipsStore<CharacterAnimationClipId> = use(allAnimationsPromise);
  const loading = useGameLoadingState();
  const loadingDispatch = useGameLoadingStateDispatch();
  const clips = useMemo(() => clipsStore, [])

  useEffect((): void => {
    if (!loading.characterAnimations && clipsStore) {
      loadingDispatch(l => ({ ...l, characterAnimations: true }))
    }
  }, [clips, loading.characterAnimations, loadingDispatch])

  return (
    <CharacterAnimationClipsStoreContext.Provider value={clips}>
      { children }
    </CharacterAnimationClipsStoreContext.Provider>
  )
}
