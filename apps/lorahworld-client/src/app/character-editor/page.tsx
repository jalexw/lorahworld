import type { ReactElement } from "react";
import CharacterEditor from "./character-editor-view";

export default async function CharacterEditorPage(): Promise<ReactElement> {
  return (
    <div className="w-screen h-screen inset-0 overflow-y-scroll">
      <CharacterEditor />
    </div>
  )
}
