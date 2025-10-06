"use client";

import { type PropsWithChildren, type ReactElement, useEffect, useState } from "react";
import { CharacterEditorCurrentConfigContext, CharacterEditorDispatchNewConfigContext } from "./CharacterEditorCurrentConfigContext";
import { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import { CharacterEditorDispatchIsRotatingContext, CharacterEditorIsRotatingContext } from "./CharacterEditorIsRotatingContext";
import { CharacterEditorDispatchPreviewAnimationContext, CharacterEditorPreviewAnimationContext } from "./CharacterEditorPreviewAnimationContext";
import type { CharacterAnimationClipId } from "@/game/character";

export default function Layout({ children }: PropsWithChildren): ReactElement {
  const [isRotating, setRotating] = useState<boolean>(true);
  const [config, setConfig] = useState<PlayerAppearanceDefinition>(DefaultCharacterAppearance)
  const [animation, setAnimation] = useState<CharacterAnimationClipId>("idle");

  useEffect(() => {

  }, [])

  return (
    <CharacterEditorDispatchPreviewAnimationContext.Provider value={setAnimation}>
      <CharacterEditorPreviewAnimationContext value={animation}>
        <CharacterEditorDispatchIsRotatingContext value={setRotating}>
          <CharacterEditorIsRotatingContext.Provider value={isRotating}>
            <CharacterEditorDispatchNewConfigContext.Provider value={setConfig}>
              <CharacterEditorCurrentConfigContext.Provider value={config}>
                { children }
              </CharacterEditorCurrentConfigContext.Provider>
            </CharacterEditorDispatchNewConfigContext.Provider>
          </CharacterEditorIsRotatingContext.Provider>
        </CharacterEditorDispatchIsRotatingContext>
      </CharacterEditorPreviewAnimationContext>
    </CharacterEditorDispatchPreviewAnimationContext.Provider>
  )

}
