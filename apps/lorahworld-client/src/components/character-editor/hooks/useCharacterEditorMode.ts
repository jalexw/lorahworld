"use client";

import { useContext } from "react";
import CharacterEditorModeContext from "@/components/character-editor/contexts/CharacterEditorModeContext";
import type { CharacterEditorMode } from "@/components/character-editor/CharacterEditorMode";

function useCharacterEditorMode(): CharacterEditorMode {
  return useContext(CharacterEditorModeContext);
}

export default useCharacterEditorMode;
