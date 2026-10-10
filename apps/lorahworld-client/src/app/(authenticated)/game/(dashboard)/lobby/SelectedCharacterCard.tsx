"use client";

import type { ReactElement } from "react";
import { Button, cn } from "@schemavaults/ui";
import { Pencil, Play, Users } from "lucide-react";
import Link from "next/link";
import type { Character } from "@/lib/Character";
import CharacterHeadshot from "@/components/character-headshot";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import JoinGameFullscreenButton from "./JoinGameFullscreenButton";

/**
 * The lobby's "playing as" card: the character the player picked on the
 * characters page (headshot + name) with the way into the game — and, on a
 * phone-sized screen, the same join taking the whole screen first —, or,
 * with nothing picked yet, a pointer to the characters page.
 */
export default function SelectedCharacterCard(): ReactElement {
  const selectedCharacter: Character | null = useSelectedCharacterStore(
    (store) => store.character,
  );

  return (
    <section
      aria-label="Your character"
      className={cn(
        "flex flex-col gap-3 rounded-md border border-border bg-card p-3",
      )}
    >
      <h3 className="font-medium">Your character</h3>
      <div className="flex flex-row items-center gap-3">
        <CharacterHeadshot
          appearance={selectedCharacter?.appearance ?? null}
          characterName={selectedCharacter?.name ?? null}
          className="h-16 w-16"
        />
        <div className="flex min-w-0 flex-col">
          <p className="truncate text-lg font-semibold">
            {selectedCharacter ? selectedCharacter.name : "No character selected"}
          </p>
          <p className="text-sm font-light text-muted-foreground">
            {selectedCharacter
              ? "Ready to join the game."
              : "Pick one of your characters to join the game."}
          </p>
        </div>
      </div>
      <div className="flex flex-row flex-wrap gap-2">
        {selectedCharacter ? (
          <>
            <Link href="/game/play" className="grow">
              <Button className="flex w-full flex-row flex-nowrap items-center gap-2 hover:cursor-pointer">
                <Play className="h-4 w-4" /> Join game as {selectedCharacter.name}
              </Button>
            </Link>
            <JoinGameFullscreenButton />
            <Link href="/game/characters">
              <Button
                variant="outline"
                className="flex flex-row flex-nowrap items-center gap-2 hover:cursor-pointer"
              >
                <Users className="h-4 w-4" /> Change
              </Button>
            </Link>
            <Link href="/game/character-editor">
              <Button
                variant="outline"
                className="flex flex-row flex-nowrap items-center gap-2 hover:cursor-pointer"
              >
                <Pencil className="h-4 w-4" /> Edit
              </Button>
            </Link>
          </>
        ) : (
          <Link href="/game/characters" className="grow">
            <Button className="flex w-full flex-row flex-nowrap items-center gap-2 hover:cursor-pointer">
              <Users className="h-4 w-4" /> Choose a character
            </Button>
          </Link>
        )}
      </div>
    </section>
  );
}
