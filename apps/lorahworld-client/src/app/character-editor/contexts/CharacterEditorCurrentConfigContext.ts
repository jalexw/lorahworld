import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import { createContext, type Dispatch, type SetStateAction } from "react";

export const CharacterEditorCurrentConfigContext =
  createContext<PlayerAppearanceDefinition | null>(null);
export const CharacterEditorDispatchNewConfigContext = createContext<
  Dispatch<SetStateAction<PlayerAppearanceDefinition>>
>(() => {
  throw new Error(
    "Not within CharacterEditorDispatchNewConfigContext.Provider render tree!",
  );
});
