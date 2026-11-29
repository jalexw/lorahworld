import "server-only";
import type { ReactElement } from "react";
import {
  CharacterEditorView,
  CharacterEditorProviders,
  CHARACTER_EDITOR_DESCRIPTION
} from "@/components/character-editor";
import type { Metadata } from "next";
import renderAtRequestTime from "@/lib/static-export/renderAtRequestTime";

export default async function CharacterEditorPage(): Promise<ReactElement> {
  await renderAtRequestTime();
  return (
    <CharacterEditorProviders>
      {/* The dashboard's content container scrolls; this only positions the
          editor's absolute exit button below the dashboard header. */}
      <div className="relative w-full min-h-full">
        <CharacterEditorView resumeHref="/game/lobby" />
      </div>
    </CharacterEditorProviders>
  );
}

export const metadata: Metadata = {
  description: CHARACTER_EDITOR_DESCRIPTION,
};
