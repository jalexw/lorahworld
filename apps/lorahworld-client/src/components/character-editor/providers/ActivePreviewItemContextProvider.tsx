"use client";

import { type PropsWithChildren, type ReactElement, useState } from "react";
import {
  CharacterEditorDispatchPreviewItemContext,
  CharacterEditorPreviewItemContext,
} from "@/components/character-editor/contexts/CharacterEditorPreviewItemContext";
import type { ItemTypeId } from "@lorahworld/common/Inventory";

export default function ActivePreviewItemContextProvider({
  children,
}: PropsWithChildren): ReactElement {
  const [item, setItem] = useState<ItemTypeId | null>(null);
  return (
    <CharacterEditorDispatchPreviewItemContext.Provider value={setItem}>
      <CharacterEditorPreviewItemContext value={item}>
        {children}
      </CharacterEditorPreviewItemContext>
    </CharacterEditorDispatchPreviewItemContext.Provider>
  );
}
