"use client";

import { useToast } from "@schemavaults/ui";
import { useCallback } from "react";
import useUpdateCharacterEditorConfig from "./useUpdateCharacterEditorConfig";
import type { CharacterAppearancePreset } from "@/lib/character-appearance-presets";

/**
 * Replace the whole appearance open in the editor with a preset's. Every
 * setting is overridden — a preset is a complete appearance — so the previous
 * character's colours and styles do not linger.
 */
export default function useApplyCharacterAppearancePreset(): (
  preset: CharacterAppearancePreset,
) => void {
  const { toast } = useToast();
  const setConfig = useUpdateCharacterEditorConfig();

  return useCallback(
    function applyPreset(preset: CharacterAppearancePreset): void {
      setConfig({ ...preset.appearance });
      toast({
        title: `Applied the "${preset.name}" preset`,
        description: "Every appearance setting now matches the preset.",
      });
    },
    [setConfig, toast],
  );
}
