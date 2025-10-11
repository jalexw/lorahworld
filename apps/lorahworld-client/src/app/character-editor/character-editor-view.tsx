"use client";

import type { ReactElement } from "react";
import useDebug from "@/hooks/useDebug";
import CHARACTER_EDITOR_DESCRIPTION from "./description";
import CharacterEditorControlTabs from "./character-editor-control-tabs";
import CharacterPreviewView from "./character-preview-view";

export function CharacterEditor(): ReactElement {
  const debug: boolean = useDebug();
  if (debug) {
    console.log("[CharacterEditor] render()");
  }
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 text-center">
          <h1 className="text-4xl font-bold text-foreground mb-2 text-balance">
            Lorahworld Character Editor
          </h1>
          <p className="text-muted-foreground text-lg">
            {CHARACTER_EDITOR_DESCRIPTION}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 3D Preview */}
          <CharacterPreviewView />

          {/* Controls */}
          <CharacterEditorControlTabs />
        </div>
      </div>
    </div>
  );
}

export default CharacterEditor;
