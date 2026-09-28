"use client";

import type { ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import CharacterSelect from "./CharacterSelect";

/**
 * The characters page inside the dashboard: every character this player owns,
 * which one they will play as, and a form to create another. The lobby only
 * shows the selected character and links here to change it.
 */
export default function GameCharactersView(): ReactElement {
  return (
    <div className={cn("w-full p-4", "flex flex-col gap-4")}>
      <div className="flex-shrink-0">
        <h1 className="font-bold text-2xl">Characters</h1>
        <p className="font-light text-muted-foreground">
          Pick the character you will play as, edit its appearance, or create a
          new one. Character names are unique across the whole server.
        </p>
      </div>
      <section id="character-select-section" className="max-w-3xl">
        <CharacterSelect />
      </section>
    </div>
  );
}
