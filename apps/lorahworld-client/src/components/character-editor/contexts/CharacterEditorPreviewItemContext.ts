import type { ItemTypeId } from "@lorahworld/common/Inventory";
import { createContext, type Dispatch, type SetStateAction } from "react";

/** Item the editor's 3D preview character is holding (null = empty hands). */
export const CharacterEditorPreviewItemContext =
  createContext<ItemTypeId | null>(null);
export const CharacterEditorDispatchPreviewItemContext = createContext<
  Dispatch<SetStateAction<ItemTypeId | null>>
>((): never => {
  throw new Error(
    "Not within CharacterEditorDispatchPreviewItemContext.Provider render tree!",
  );
});
