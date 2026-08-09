"use client";

import { useContext } from "react";
import {
  CharacterEditorPreviewAnimationPlaybackContext,
  CharacterEditorReplayPreviewAnimationContext,
} from "@/components/character-editor/contexts/CharacterEditorPreviewAnimationContext";

/** Restart the preview animation from its first keyframe. */
export default function useReplayPreviewAnimation(): () => void {
  return useContext(CharacterEditorReplayPreviewAnimationContext);
}

/**
 * Counter identifying the current playback of the active preview animation.
 * It changes both when a different clip is selected and when the current clip
 * is replayed, so an effect that depends on it restarts playback either way.
 */
export function usePreviewAnimationPlayback(): number {
  return useContext(CharacterEditorPreviewAnimationPlaybackContext);
}
