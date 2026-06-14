import type { ReactElement } from "react";
import {
  CharacterEditorView,
  CharacterEditorProviders,
  CHARACTER_EDITOR_DESCRIPTION
} from "@/components/character-editor";
import type { Metadata } from "next";
import "server-only";

export default async function CharacterEditorPage(): Promise<ReactElement> {
  return (
    <CharacterEditorProviders>
      <div className="w-screen h-screen inset-0 overflow-y-scroll">
        <CharacterEditorView />
      </div>
    </CharacterEditorProviders>
  );
}

export const metadata: Metadata = {
  description: CHARACTER_EDITOR_DESCRIPTION,
};
