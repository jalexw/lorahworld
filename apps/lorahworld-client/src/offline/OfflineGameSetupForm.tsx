"use client";

import { useMemo, useState, type FormEvent, type ReactElement } from "react";
import { Button, Checkbox, Input, Label } from "@schemavaults/ui";
import { Dices, Play } from "lucide-react";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import LookChoiceCard from "@/app/(authenticated)/game/welcome/LookChoiceCard";
import { validateCharacterName } from "@/app/(authenticated)/game/welcome/first-join-flow";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import randomCharacterAppearance from "@/lib/randomCharacterAppearance";
import useSavedCharacterAppearanceStore from "@/hooks/useSavedCharacterAppearanceStore";
import type { OfflineGameSettings } from "./offline-game-settings";
import {
  findOfflineLookChoice,
  offlineLookChoices,
  type OfflineLookChoice,
} from "./offline-look-choices";

export interface OfflineGameStart {
  name: string;
  appearance: PlayerAppearanceDefinition;
  tutorial: boolean;
}

export interface OfflineGameSetupFormProps {
  /** What the last offline game was started with. */
  initialSettings: OfflineGameSettings;
  /** Why the last attempt to start did not work, if it did not. */
  error: string | null;
  onStart: (start: OfflineGameStart) => void;
}

/**
 * The offline game's "lobby", in one panel: name the character, pick its
 * look (the player's own, a ready-made one, or a roll of the dice), choose
 * whether to begin in the tutorial, and start a new world.
 */
export default function OfflineGameSetupForm({
  initialSettings,
  error,
  onStart,
}: OfflineGameSetupFormProps): ReactElement {
  const [name, setName] = useState<string>(initialSettings.name);
  const [nameError, setNameError] = useState<string | null>(null);
  const [tutorial, setTutorial] = useState<boolean>(initialSettings.tutorial);
  const [appearance, setAppearance] = useState<PlayerAppearanceDefinition>(
    initialSettings.appearance ?? DefaultCharacterAppearance,
  );
  const savedEditorAppearance = useSavedCharacterAppearanceStore(
    (store) => store.appearance ?? null,
  );
  // The looks on offer stay as they were when the form opened: choosing
  // another must not make "your last look" vanish from the list
  const choices: readonly OfflineLookChoice[] = useMemo(
    () =>
      offlineLookChoices({
        lastOfflineAppearance: initialSettings.appearance,
        savedEditorAppearance,
      }),
    [initialSettings.appearance, savedEditorAppearance],
  );
  const selected: OfflineLookChoice | null = findOfflineLookChoice(choices, appearance);
  const randomSelected: boolean = selected === null;

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const validation = validateCharacterName(name);
    if (!validation.ok) {
      setNameError(validation.message);
      return;
    }
    onStart({ name: validation.name, appearance, tutorial });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-semibold">Play offline</h2>
        <p className="text-sm text-muted-foreground">
          The whole game runs on this device — no sign in, no server, no
          connection needed. Nothing is saved: every game starts a new world.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="offline-character-name">Character name</Label>
        <Input
          id="offline-character-name"
          name="offline-character-name"
          autoComplete="off"
          maxLength={32}
          placeholder="e.g. Lorah"
          value={name}
          aria-invalid={nameError !== null}
          aria-describedby={nameError ? "offline-character-name-error" : undefined}
          onChange={(event): void => {
            setName(event.target.value);
            setNameError(null);
          }}
        />
        {nameError && (
          <p
            id="offline-character-name-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {nameError}
          </p>
        )}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Look</legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {choices.map(
            (choice: OfflineLookChoice): ReactElement => (
              <LookChoiceCard
                key={choice.id}
                label={choice.label}
                description={choice.description}
                appearance={choice.appearance}
                selected={selected?.id === choice.id}
                onSelect={(): void => setAppearance(choice.appearance)}
              />
            ),
          )}
          <LookChoiceCard
            label="Surprise me"
            description="Roll a random build, face, hair and outfit."
            appearance={randomSelected ? appearance : null}
            selected={randomSelected}
            onSelect={(): void => setAppearance(randomCharacterAppearance())}
          >
            {randomSelected && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={(): void => setAppearance(randomCharacterAppearance())}
                className="flex w-fit flex-row items-center gap-2 hover:cursor-pointer"
              >
                <Dices className="h-4 w-4" /> Roll again
              </Button>
            )}
          </LookChoiceCard>
        </div>
      </fieldset>

      <div className="flex flex-row items-start gap-2">
        <Checkbox
          id="offline-tutorial"
          checked={tutorial}
          onCheckedChange={(checked): void => setTutorial(checked === true)}
          className="mt-0.5"
        />
        <div className="flex flex-col gap-0.5">
          <Label htmlFor="offline-tutorial">Start with the tutorial</Label>
          <p className="text-xs text-muted-foreground">
            Begin in the vale and learn the ropes before setting out. Untick
            it to start straight in the open world.
          </p>
        </div>
      </div>

      <Button
        type="submit"
        disabled={name.trim().length === 0}
        className="flex flex-row items-center gap-2 self-end hover:cursor-pointer"
      >
        <Play className="h-4 w-4" /> Start a new world
      </Button>
    </form>
  );
}
