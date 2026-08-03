import { createContext } from "react";
import type { CharacterEditorMode } from "@/components/character-editor/CharacterEditorMode";

export const CharacterEditorModeContext =
  createContext<CharacterEditorMode>("online");

export default CharacterEditorModeContext;
