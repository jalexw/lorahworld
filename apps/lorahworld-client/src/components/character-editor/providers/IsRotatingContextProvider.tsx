"use client";

import { type PropsWithChildren, type ReactElement, useState } from "react";
import {
  CharacterEditorDispatchIsRotatingContext,
  CharacterEditorIsRotatingContext,
} from "@/components/character-editor/contexts/CharacterEditorIsRotatingContext";

export default function IsRotatingContextProvider({
  children,
}: PropsWithChildren): ReactElement {
  const [isRotating, setRotating] = useState<boolean>(true);

  return (
    <CharacterEditorDispatchIsRotatingContext value={setRotating}>
      <CharacterEditorIsRotatingContext.Provider value={isRotating}>
        {children}
      </CharacterEditorIsRotatingContext.Provider>
    </CharacterEditorDispatchIsRotatingContext>
  );
}
