"use client";

import { useToast } from "@schemavaults/ui";
import { useCallback } from "react";
import useUpdateCharacterEditorConfig from "./useUpdateCharacterEditorConfig";
import randomCharacterAppearance from "@/lib/randomCharacterAppearance";

export default function useRandomizeCharacterAppearance(): () => void {
  const { toast } = useToast();
  const setConfig = useUpdateCharacterEditorConfig();

  return useCallback(
    function randomizeAppearance(): void {
      setConfig(randomCharacterAppearance());
      toast({
        title: "Rolled a random character appearance",
      });
    },
    [setConfig, toast],
  );
}
