"use client";

import { useContext } from "react";
import { CharacterEditorPreviewAnimationContext } from "@/components/character-editor/contexts/CharacterEditorPreviewAnimationContext";
import { CharacterAnimationClipId } from "@/game/character";

export default function useActivePreviewAnimation(): CharacterAnimationClipId | null {
  const activePreviewAnimation: CharacterAnimationClipId | null = useContext(
    CharacterEditorPreviewAnimationContext,
  );
  return activePreviewAnimation;
}
