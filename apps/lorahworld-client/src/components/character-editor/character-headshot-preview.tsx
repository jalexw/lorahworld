"use client";

import type { ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import CharacterHeadshot from "@/components/character-headshot";

/**
 * The pixel-art headshot of the character currently being edited, overlaid on
 * the 3D preview. It is the portrait other players see beside this character's
 * name in the lobby, so it redraws from the live editor config as the
 * appearance is tweaked.
 *
 * Pointer events pass straight through it so it never steals a drag from the
 * preview's orbit controls.
 */
export function CharacterHeadshotPreview(): ReactElement {
  const config: PlayerAppearanceDefinition = useCharacterEditorConfig();

  return (
    <div
      className={cn(
        "pointer-events-none absolute left-3 top-3 z-10",
        "flex flex-col items-center gap-1",
        "rounded-md border border-border bg-background/75 p-2",
      )}
    >
      <CharacterHeadshot appearance={config} className="h-24 w-24" />
      <span
        className={cn(
          "text-[10px] font-medium uppercase tracking-wide",
          "text-muted-foreground",
        )}
      >
        Headshot
      </span>
    </div>
  );
}

export default CharacterHeadshotPreview;
