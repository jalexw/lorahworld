"use client";

import { useCallback } from "react";
import { useToast } from "@schemavaults/ui";
import useUpdateCharacterEditorConfig from "@/components/character-editor/hooks/useUpdateCharacterEditorConfig";
import parseCharacterAppearanceJson, {
  type ParseCharacterAppearanceJsonResult,
} from "@/lib/parseCharacterAppearanceJson";

/**
 * Replace the appearance open in the editor with the contents of an uploaded
 * JSON file. Invalid files are rejected with a toast and leave the current
 * editor state untouched.
 */
export default function useImportCharacterAppearanceJson(): (
  file: File,
) => Promise<void> {
  const { toast } = useToast();
  const setConfig = useUpdateCharacterEditorConfig();

  return useCallback(
    async function importCharacterAppearanceJson(file: File): Promise<void> {
      let fileContents: string;
      try {
        fileContents = await file.text();
      } catch (e: unknown) {
        console.error("Failed to read character appearance file: ", e);
        toast({
          variant: "destructive",
          title: "Could not read that file!",
        });
        return;
      }

      const result: ParseCharacterAppearanceJsonResult =
        parseCharacterAppearanceJson(fileContents);

      if (!result.success) {
        toast({
          variant: "destructive",
          title: `'${file.name}' is not a valid character appearance!`,
          description: result.error,
        });
        return;
      }

      setConfig(result.appearance);
      toast({
        title: `Loaded appearance from '${file.name}'`,
        description: "The preview now shows the imported character.",
      });
    },
    [setConfig, toast],
  );
}
