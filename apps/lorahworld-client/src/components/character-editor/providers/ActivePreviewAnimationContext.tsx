"use client";

import { type PropsWithChildren, type ReactElement, useState } from "react";
import {
  CharacterEditorDispatchPreviewAnimationContext,
  CharacterEditorPreviewAnimationContext,
} from "@/components/character-editor/contexts/CharacterEditorPreviewAnimationContext";
import type { CharacterAnimationClipId } from "@/game/character";

export default function ActivePreviewAnimationContext({
  children,
}: PropsWithChildren): ReactElement {
  const [animation, setAnimation] = useState<CharacterAnimationClipId>("idle");
  return (
    <CharacterEditorDispatchPreviewAnimationContext.Provider
      value={setAnimation}
    >
      <CharacterEditorPreviewAnimationContext value={animation}>
        {children}
      </CharacterEditorPreviewAnimationContext>
    </CharacterEditorDispatchPreviewAnimationContext.Provider>
  );
}
