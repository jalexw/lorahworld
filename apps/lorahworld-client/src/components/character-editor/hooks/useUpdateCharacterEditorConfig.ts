"use client";

import { type Dispatch, type SetStateAction, useContext } from "react";
import { CharacterEditorDispatchNewConfigContext } from "@/components/character-editor/contexts/CharacterEditorCurrentConfigContext";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

function useUpdateCharacterEditorConfig(): Dispatch<
  SetStateAction<PlayerAppearanceDefinition>
> {
  const setConfig = useContext(CharacterEditorDispatchNewConfigContext);
  return setConfig;
}

export default useUpdateCharacterEditorConfig;
