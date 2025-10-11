import type { ReactElement } from "react";
import CharacterEditor from "./character-editor-view";
import type { Metadata } from "next";
import CHARACTER_EDITOR_DESCRIPTION from "./description";
import CharacterEditorProviders from "./character-editor-providers";

export default async function CharacterEditorPage(): Promise<ReactElement> {
  return (
    <CharacterEditorProviders>
      <div className="w-screen h-screen inset-0 overflow-y-scroll">
        <CharacterEditor />
      </div>
    </CharacterEditorProviders>
  );
}

export const metadata: Metadata = {
  description: CHARACTER_EDITOR_DESCRIPTION,
};
