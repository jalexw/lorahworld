"use client";

import { useToast } from "@schemavaults/ui";
import { useCallback } from "react";
import useUpdateCharacterEditorConfig from "./useUpdateCharacterEditorConfig";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";

export default function useResetCharacterAppearance(): () => void {
  const { toast } = useToast();
  const setConfig = useUpdateCharacterEditorConfig();

  return useCallback(
    function resetAppearance(): void {
      setConfig(DefaultCharacterAppearance);
      toast({
        title: "Reset character to default appearance",
      });
    },
    [setConfig],
  );
}
