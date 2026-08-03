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
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";

export default function CurrentAppearanceConfigContextProvider({
  children,
}: PropsWithChildren): ReactElement {
  // When a character is selected in the lobby, the editor edits that
  // character's appearance; otherwise it edits the local draft used when
  // creating a brand new character.
  const selectedCharacterAppearance: PlayerAppearanceDefinition | undefined =
    useSelectedCharacterStore((store) => store.character?.appearance);
  const savedDraftAppearance: PlayerAppearanceDefinition | null =
    useSavedCharacterAppearance();

  const existingSavedAppearance: PlayerAppearanceDefinition | null =
    selectedCharacterAppearance ?? savedDraftAppearance;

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
