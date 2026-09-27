"use client";

import { type PropsWithChildren, type ReactElement, useState } from "react";
import {
  CharacterEditorDispatchPreviewEquipmentContext,
  CharacterEditorPreviewEquipmentContext,
} from "@/components/character-editor/contexts/CharacterEditorPreviewEquipmentContext";
import {
  createDefaultPreviewEquipmentSelection,
  type PreviewEquipmentSelection,
} from "../preview-equipment";

export default function PreviewEquipmentContextProvider({
  children,
}: PropsWithChildren): ReactElement {
  const [selection, setSelection] = useState<PreviewEquipmentSelection>(
    createDefaultPreviewEquipmentSelection,
  );
  return (
    <CharacterEditorDispatchPreviewEquipmentContext.Provider value={setSelection}>
      <CharacterEditorPreviewEquipmentContext value={selection}>
        {children}
      </CharacterEditorPreviewEquipmentContext>
    </CharacterEditorDispatchPreviewEquipmentContext.Provider>
  );
}
