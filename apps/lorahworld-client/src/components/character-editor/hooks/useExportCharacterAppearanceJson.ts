"use client";

import { useCallback } from "react";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

export const CHARACTER_APPEARANCE_EXPORT_FILENAME =
  "character-config.json" as const satisfies string;

/**
 * Download the appearance currently open in the editor as a JSON file, which
 * can be re-imported later (see {@link useImportCharacterAppearanceJson}).
 */
export default function useExportCharacterAppearanceJson(): () => void {
  const config: PlayerAppearanceDefinition = useCharacterEditorConfig();

  return useCallback(
    function exportCharacterAppearanceJson(): void {
      const jsonData: string = JSON.stringify(config, null, 2);
      const blob = new Blob([jsonData], { type: "application/json" });
      const url: string = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = CHARACTER_APPEARANCE_EXPORT_FILENAME;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    [config],
  );
}
