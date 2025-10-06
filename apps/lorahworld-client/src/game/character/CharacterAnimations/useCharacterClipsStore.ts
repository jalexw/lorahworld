"use client";

import { useContext } from "react";
import type CharacterAnimationClipsStore from "./CharacterAnimationClipsStore";
import CharacterAnimationClipsStoreContext from "@/contexts/CharacterAnimationClipsStoreContext";

function useCharacterClipsStore<TClipNames extends string>(): CharacterAnimationClipsStore<TClipNames> {
  const clipsStore = useContext(CharacterAnimationClipsStoreContext)
  if (!clipsStore) {
    throw new Error(
      "Failed to load character animations clip store from context!" +
      " " +
      "Is this within a CharacterAnimationClipsStoreContext.Provider render tree?"
    );
  }
  return clipsStore satisfies CharacterAnimationClipsStore<string> as CharacterAnimationClipsStore<TClipNames>;
}

export { useCharacterClipsStore, useCharacterClipsStore as default };
