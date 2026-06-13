"use client";

import {
  type PropsWithChildren,
  type ReactElement,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  CharacterEditorCurrentConfigContext,
  CharacterEditorDispatchNewConfigContext,
} from "@/components/character-editor/contexts/CharacterEditorCurrentConfigContext";
import {
  DefaultCharacterAppearance,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import useSavedCharacterAppearance from "@/hooks/useSavedCharacterAppearance";

export default function CurrentAppearanceConfigContextProvider({
  children,
}: PropsWithChildren): ReactElement {
  const existingSavedAppearance: PlayerAppearanceDefinition | null =
    useSavedCharacterAppearance();

  const initialConfig: PlayerAppearanceDefinition = useMemo(() => {
    return existingSavedAppearance
      ? existingSavedAppearance
      : DefaultCharacterAppearance;
  }, []);

  const [config, setConfig] =
    useState<PlayerAppearanceDefinition>(initialConfig);

  useEffect(() => {
    if (existingSavedAppearance) {
      setConfig(existingSavedAppearance);
    }
  }, [setConfig, existingSavedAppearance]);

  return (
    <CharacterEditorDispatchNewConfigContext.Provider value={setConfig}>
      <CharacterEditorCurrentConfigContext.Provider value={config}>
        {children}
      </CharacterEditorCurrentConfigContext.Provider>
    </CharacterEditorDispatchNewConfigContext.Provider>
  );
}
