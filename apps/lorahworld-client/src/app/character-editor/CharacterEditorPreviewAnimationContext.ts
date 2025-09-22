import { createContext, type Dispatch, type SetStateAction } from "react";

export const CharacterEditorPreviewAnimationContext = createContext<string | null>(null);
export const CharacterEditorDispatchPreviewAnimationContext = createContext<Dispatch<SetStateAction<string>>>((): never => {
  throw new Error("Not within CharacterEditorDispatchPreviewAnimationContext.Provider render tree!")
});
