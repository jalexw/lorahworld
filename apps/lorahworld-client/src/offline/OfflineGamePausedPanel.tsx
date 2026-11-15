"use client";

import type { ReactElement } from "react";
import { Button } from "@schemavaults/ui";
import { Play, Trash2 } from "lucide-react";
import CharacterHeadshot from "@/components/character-headshot";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";

export interface OfflineGamePausedPanelProps {
  onContinue: () => void;
  onEndWorld: () => void;
}

/**
 * What the offline page shows once the player has left a game whose world
 * is still running on this device: go back in where they left off, or end
 * that world and set up a new one.
 */
export default function OfflineGamePausedPanel({
  onContinue,
  onEndWorld,
}: OfflineGamePausedPanelProps): ReactElement {
  const character = useSelectedCharacterStore((store) => store.character);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-row items-center gap-4">
        <CharacterHeadshot
          appearance={character?.appearance ?? null}
          characterName={character?.name ?? null}
          className="h-20 w-20 shrink-0"
        />
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-semibold">
            {character ? `${character.name}'s world is waiting` : "Your world is waiting"}
          </h2>
          <p className="text-sm text-muted-foreground">
            It keeps running on this device while this page stays open.
            Closing or reloading the page ends it — nothing is saved.
          </p>
        </div>
      </div>
      <div className="flex flex-row flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onEndWorld}
          className="flex flex-row items-center gap-2 hover:cursor-pointer"
        >
          <Trash2 className="h-4 w-4" /> End this world
        </Button>
        <Button
          type="button"
          onClick={onContinue}
          className="flex flex-row items-center gap-2 hover:cursor-pointer"
        >
          <Play className="h-4 w-4" /> Continue
        </Button>
      </div>
    </div>
  );
}
