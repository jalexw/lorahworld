import "server-only";
import type { ReactElement } from "react";
import {
  CharacterEditorView,
  CharacterEditorProviders,
  CHARACTER_EDITOR_DESCRIPTION
} from "@/components/character-editor";
import type { Metadata } from "next";
import { connection } from "next/server";

export default async function CharacterEditorPage(): Promise<ReactElement> {
  await connection();
  return (
    <CharacterEditorProviders>
      <div className="w-screen h-screen inset-0 overflow-y-scroll">
        <CharacterEditorView resumeHref="/game/lobby" />
      </div>
    </CharacterEditorProviders>
  );
}

export const metadata: Metadata = {
  description: CHARACTER_EDITOR_DESCRIPTION,
};
