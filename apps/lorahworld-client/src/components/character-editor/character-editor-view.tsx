"use client";

import type { ReactElement } from "react";
import useDebug from "@/hooks/useDebug";
import CHARACTER_EDITOR_DESCRIPTION, {
  OFFLINE_CHARACTER_EDITOR_DESCRIPTION,
} from "./description";
import CharacterEditorControlTabs from "./character-editor-control-tabs";
import CharacterPreviewView from "./character-preview-view";
import ExitCharacterEditorWithoutSavingButton from "./exit-character-editor-without-saving";
import PreviewSettingsRow from "./preview-settings-row";
import CharacterAppearanceJsonRow from "./character-appearance-json-row";
import CharacterAppearancePresetsRow from "./character-appearance-presets-row";
import EditingCharacterName from "./editing-character-name";
import useCharacterEditorMode from "./hooks/useCharacterEditorMode";
import type { CharacterEditorMode } from "./CharacterEditorMode";

export interface CharacterEditorProps {
  /**
   * Where the exit button (and, in `online` mode, "Save and play") sends the
   * user once they are done with the editor.
   */
  resumeHref: string;
}

export function CharacterEditor({
  resumeHref,
}: CharacterEditorProps): ReactElement {
  const debug: boolean = useDebug();
  const mode: CharacterEditorMode = useCharacterEditorMode();
  const offline: boolean = mode === "offline";
  if (debug) {
    console.log("[CharacterEditor] render()");
  }
  return (
    <>
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-6 text-center">
            <h1 className="font-display text-4xl font-bold tracking-wide text-foreground mb-2 text-balance">
              <span className="hidden md:inline">Lorahworld </span>Character
              Editor
            </h1>
            <p className="text-muted-foreground text-lg">
              {offline
                ? OFFLINE_CHARACTER_EDITOR_DESCRIPTION
                : CHARACTER_EDITOR_DESCRIPTION}
            </p>
            {/* Offline editing is not tied to one of the player's characters */}
            {!offline && <EditingCharacterName />}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 3D Preview */}
            <CharacterPreviewView resumeHref={resumeHref} />

            {/* Controls */}
            <CharacterEditorControlTabs />
          </div>

          {/* Rows below (and outside of) the preview + customization tabs */}
          <div className="mt-6 space-y-6">
            <PreviewSettingsRow />

            <CharacterAppearanceJsonRow />

            <CharacterAppearancePresetsRow />
          </div>
        </div>
      </div>
      <ExitCharacterEditorWithoutSavingButton
        href={resumeHref}
        label={
          offline
            ? "Leave the offline character appearance editor"
            : "Exit character editor without saving"
        }
        className="absolute right-4 top-4"
      />
    </>
  );
}

export default CharacterEditor;
