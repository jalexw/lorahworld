import type { CharacterAnimationClipId } from "@/game/character";
import { createContext, type Dispatch, type SetStateAction } from "react";

export const CharacterEditorPreviewAnimationContext = createContext<CharacterAnimationClipId | null>(null);
export const CharacterEditorDispatchPreviewAnimationContext = createContext<Dispatch<SetStateAction<CharacterAnimationClipId>>>((): never => {
  throw new Error("Not within CharacterEditorDispatchPreviewAnimationContext.Provider render tree!")
});
