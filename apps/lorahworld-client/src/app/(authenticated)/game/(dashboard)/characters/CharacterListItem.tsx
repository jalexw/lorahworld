"use client";

import type { ReactElement } from "react";
import { Badge, Button, cn } from "@schemavaults/ui";
import { Check, Pencil, Play } from "lucide-react";
import Link from "next/link";
import type { Character } from "@/lib/Character";
import CharacterHeadshot from "@/components/character-headshot";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import DeleteCharacterButton from "./DeleteCharacterButton";

/**
 * One of the player's characters: a headshot and the name (click to select
 * it), and, for the selected character, the way into the editor and the game.
 */
export default function CharacterListItem({
  character,
}: {
  character: Character;
}): ReactElement {
  const { character: selectedCharacter, selectCharacter } =
    useSelectedCharacterStore();
  const isSelected: boolean =
    selectedCharacter?.character_id === character.character_id;

  return (
    <li
      className={cn(
        "w-full",
        "flex flex-row flex-wrap items-center justify-between gap-2",
        "rounded-md border p-2",
        isSelected ? "border-primary bg-accent" : "border-border bg-card",
      )}
    >
      <button
        type="button"
        className={cn(
          "flex min-w-0 grow flex-row items-center gap-3 text-left",
          "hover:cursor-pointer",
        )}
        // Named after the character alone (not the headshot's alt text or the
        // badge), so "select <name>" reads and tests the same in any state.
        aria-label={character.name}
        aria-pressed={isSelected}
        onClick={(): void => selectCharacter(character)}
      >
        <CharacterHeadshot
          appearance={character.appearance}
          characterName={character.name}
        />
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{character.name}</span>
          {isSelected && (
            <Badge className="w-fit gap-1 text-[10px] leading-4">
              <Check className="h-3 w-3" aria-hidden="true" /> Selected
            </Badge>
          )}
        </span>
      </button>
      <div className="flex shrink-0 flex-row items-center gap-2">
        {isSelected && (
          <>
            <Link href="/game/character-editor">
              <Button
                variant="outline"
                size="sm"
                className="flex flex-row items-center gap-2"
              >
                <Pencil className="h-4 w-4" />
                Edit Appearance
              </Button>
            </Link>
            <Link href="/game/play">
              <Button size="sm" className="flex flex-row items-center gap-2">
                <Play className="h-4 w-4" />
                Play
              </Button>
            </Link>
          </>
        )}
        <DeleteCharacterButton character={character} />
      </div>
    </li>
  );
}
