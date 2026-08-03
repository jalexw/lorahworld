"use client";

import { useContext } from "react";
import { CharacterEditorPreviewItemContext } from "@/components/character-editor/contexts/CharacterEditorPreviewItemContext";
import type { ItemTypeId } from "@lorahworld/common/Inventory";

/** Item the editor's 3D preview character is holding (null = empty hands). */
export default function useActivePreviewItem(): ItemTypeId | null {
  const activePreviewItem: ItemTypeId | null = useContext(
    CharacterEditorPreviewItemContext,
  );
  return activePreviewItem;
}
