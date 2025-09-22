
"use client";

import { type Dispatch, type SetStateAction, useContext } from "react";
import { CharacterEditorDispatchNewConfigContext } from "./CharacterEditorCurrentConfigContext";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

function useUpdateCharacterEditorConfig(): Dispatch<SetStateAction<PlayerAppearanceDefinition>> {
  const setConfig = useContext(CharacterEditorDispatchNewConfigContext);
  return setConfig;
}

export default useUpdateCharacterEditorConfig;
