"use client";

import { useContext } from "react";
import { CharacterEditorCurrentConfigContext } from "@/components/character-editor/contexts/CharacterEditorCurrentConfigContext";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

function useCharacterEditorConfig(): PlayerAppearanceDefinition {
  const config = useContext(CharacterEditorCurrentConfigContext);
  if (!config) {
    throw new Error(
      "Not within CharacterEditorCurrentConfigContext.Provider render tree!",
    );
  }
  return config;
}

export default useCharacterEditorConfig;
