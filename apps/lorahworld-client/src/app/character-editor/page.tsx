import type { ReactElement } from "react";
import CharacterEditor from "./character-editor-view";
import type { Metadata } from "next";
import CHARACTER_EDITOR_DESCRIPTION from "./description";

export default async function CharacterEditorPage(): Promise<ReactElement> {
  return (
    <div className="w-screen h-screen inset-0 overflow-y-scroll">
      <CharacterEditor />
    </div>
  )
}

export const metadata: Metadata = {
  description: CHARACTER_EDITOR_DESCRIPTION
}
