import { createContext, type Dispatch, type SetStateAction } from "react";
import {
  createDefaultPreviewEquipmentSelection,
  type PreviewEquipmentSelection,
} from "../preview-equipment";

/** What the editor's 3D preview character wears (the "try on" selection). */
export const CharacterEditorPreviewEquipmentContext =
  createContext<PreviewEquipmentSelection>(createDefaultPreviewEquipmentSelection());
export const CharacterEditorDispatchPreviewEquipmentContext = createContext<
  Dispatch<SetStateAction<PreviewEquipmentSelection>>
>((): never => {
  throw new Error(
    "Not within CharacterEditorDispatchPreviewEquipmentContext.Provider render tree!",
  );
});
