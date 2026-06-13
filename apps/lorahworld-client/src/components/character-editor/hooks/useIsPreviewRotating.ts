"use client";

import { type Dispatch, type SetStateAction, useContext } from "react";
import {
  CharacterEditorDispatchIsRotatingContext,
  CharacterEditorIsRotatingContext,
} from "@/components/character-editor/contexts/CharacterEditorIsRotatingContext";

export function useIsPreviewRotating(): boolean {
  const rotating = useContext(CharacterEditorIsRotatingContext);
  if (typeof rotating !== "boolean") {
    throw new Error(
      "Not within CharacterEditorIsRotatingContext.Provider render tree!",
    );
  }
  return rotating;
}

export function useSetIsPreviewRotating(): Dispatch<SetStateAction<boolean>> {
  return useContext(CharacterEditorDispatchIsRotatingContext);
}

export default useIsPreviewRotating;
