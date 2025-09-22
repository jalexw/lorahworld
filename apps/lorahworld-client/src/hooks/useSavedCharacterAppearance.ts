"use client";

import SavedCharacterAppearanceContext from "@/contexts/SavedCharacterAppearanceContext";
import type { PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";
import { useContext } from "react";

function useSavedCharacterAppearance(): PlayerAppearanceDefinition {
  const character = useContext(SavedCharacterAppearanceContext);
  if (!character) {
    throw new Error("Not within SavedCharacterAppearanceContext!")
  }
  return character;
}

export default useSavedCharacterAppearance;
