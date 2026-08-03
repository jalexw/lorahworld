"use client";

import type { ReactElement } from "react";
import { Badge } from "@schemavaults/ui";
import { User } from "lucide-react";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import type { Character } from "@/lib/Character";

/**
 * Names the character whose appearance the editor is about to save over. With
 * no character selected in the lobby the editor edits the local draft that
 * seeds newly created characters, so say that instead.
 */
export default function EditingCharacterName(): ReactElement {
  const character: Character | null = useSelectedCharacterStore(
    (store) => store.character,
  );

  return (
    <div className="flex items-center justify-center mt-3">
      <Badge variant="secondary" className="flex items-center gap-2 text-sm">
        <User className="w-4 h-4" />
        {character ? (
          <span>
            Editing <span className="font-semibold">{character.name}</span>
          </span>
        ) : (
          <span>
            No character selected — editing the appearance new characters start
            with
          </span>
        )}
      </Badge>
    </div>
  );
}
