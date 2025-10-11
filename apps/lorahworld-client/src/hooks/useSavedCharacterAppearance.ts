"use client";

import type { PlayerAppearanceDefinition } from "@/lib/PlayerAppearanceDefinition";
import useSavedCharacterAppearanceStore from "@/hooks/useSavedCharacterAppearanceStore";

function useSavedCharacterAppearance(): PlayerAppearanceDefinition | null {
  const { appearance } = useSavedCharacterAppearanceStore();
  return appearance ?? null;
}

export default useSavedCharacterAppearance;
