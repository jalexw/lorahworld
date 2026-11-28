import "server-only";
import type { ReactElement } from "react";
import {
  CharacterEditorView,
  CharacterEditorProviders,
  OFFLINE_CHARACTER_EDITOR_DESCRIPTION,
} from "@/components/character-editor";
import type { Metadata } from "next";
import renderAtRequestTime from "@/lib/static-export/renderAtRequestTime";

/**
 * The character editor without a game server: no sign-in, no character to save
 * to, and no "Save and play" button. Appearances are carried in and out of the
 * editor as JSON files.
 */
export default async function OfflineCharacterAppearanceEditorPage(): Promise<ReactElement> {
  await renderAtRequestTime();
  return (
    <CharacterEditorProviders mode="offline">
      <div className="w-screen h-screen inset-0 overflow-y-scroll">
        <CharacterEditorView resumeHref="/" />
      </div>
    </CharacterEditorProviders>
  );
}

export const metadata: Metadata = {
  title: "Lorahworld | Offline Character Appearance Editor",
  description: OFFLINE_CHARACTER_EDITOR_DESCRIPTION,
};
