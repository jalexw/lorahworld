"use client";

import {
  type Dispatch,
  type PropsWithChildren,
  type ReactElement,
  type SetStateAction,
  useCallback,
  useState,
} from "react";
import {
  CharacterEditorDispatchPreviewAnimationContext,
  CharacterEditorPreviewAnimationContext,
  CharacterEditorPreviewAnimationPlaybackContext,
  CharacterEditorReplayPreviewAnimationContext,
} from "@/components/character-editor/contexts/CharacterEditorPreviewAnimationContext";
import type { CharacterAnimationClipId } from "@/game/character";

export default function ActivePreviewAnimationContext({
  children,
}: PropsWithChildren): ReactElement {
  const [animation, setAnimationState] =
    useState<CharacterAnimationClipId>("idle");
  // Selecting the same clip again is not a state change, so playback is keyed
  // off this counter rather than off the clip id alone.
  const [playback, setPlayback] = useState<number>(0);

  const replayAnimation = useCallback((): void => {
    setPlayback((previous: number): number => previous + 1);
  }, []);

  const setAnimation = useCallback<
    Dispatch<SetStateAction<CharacterAnimationClipId>>
  >(
    (action: SetStateAction<CharacterAnimationClipId>): void => {
      setAnimationState(action);
      replayAnimation();
    },
    [replayAnimation],
  );

  return (
    <CharacterEditorDispatchPreviewAnimationContext.Provider
      value={setAnimation}
    >
      <CharacterEditorReplayPreviewAnimationContext value={replayAnimation}>
        <CharacterEditorPreviewAnimationPlaybackContext value={playback}>
          <CharacterEditorPreviewAnimationContext value={animation}>
            {children}
          </CharacterEditorPreviewAnimationContext>
        </CharacterEditorPreviewAnimationPlaybackContext>
      </CharacterEditorReplayPreviewAnimationContext>
    </CharacterEditorDispatchPreviewAnimationContext.Provider>
  );
}
