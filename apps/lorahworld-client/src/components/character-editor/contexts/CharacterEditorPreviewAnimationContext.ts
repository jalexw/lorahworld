import type { CharacterAnimationClipId } from "@/game/character";
import { createContext, type Dispatch, type SetStateAction } from "react";

export const CharacterEditorPreviewAnimationContext = createContext<CharacterAnimationClipId | null>(null);
export const CharacterEditorDispatchPreviewAnimationContext = createContext<Dispatch<SetStateAction<CharacterAnimationClipId>>>((): never => {
  throw new Error("Not within CharacterEditorDispatchPreviewAnimationContext.Provider render tree!")
});

/**
 * Counter bumped every time preview playback should restart from the top.
 * Selecting a clip bumps it, and so does replaying the current one — which is
 * what lets a one-shot clip (an attack swing, a spell cast) be played again
 * without having to re-select it in the animation dropdown.
 */
export const CharacterEditorPreviewAnimationPlaybackContext = createContext<number>(0);
export const CharacterEditorReplayPreviewAnimationContext = createContext<() => void>((): never => {
  throw new Error("Not within CharacterEditorReplayPreviewAnimationContext.Provider render tree!")
});
