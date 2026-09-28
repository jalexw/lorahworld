"use client";

import type { ReactElement } from "react";
import { Button } from "@schemavaults/ui";
import { ArrowLeft, ArrowRight, Dices } from "lucide-react";
import CharacterHeadshot from "@/components/character-headshot";
import CHARACTER_APPEARANCE_PRESETS, {
  type CharacterAppearancePreset,
} from "@/lib/character-appearance-presets";
import randomCharacterAppearance from "@/lib/randomCharacterAppearance";
import LookChoiceCard from "./LookChoiceCard";
import { RANDOM_LOOK_LABEL, type LookChoice } from "./first-join-flow";

export interface CharacterLookStepProps {
  name: string;
  look: LookChoice | null;
  onChoosePreset: (preset: CharacterAppearancePreset) => void;
  onRollRandom: (appearance: ReturnType<typeof randomCharacterAppearance>) => void;
  onBack: () => void;
  onContinue: () => void;
}

/** Step two: a ready-made look, or a random roll (re-rollable). */
export default function CharacterLookStep({
  name,
  look,
  onChoosePreset,
  onRollRandom,
  onBack,
  onContinue,
}: CharacterLookStepProps): ReactElement {
  const randomLook = look?.kind === "random" ? look : null;
  const randomSelected: boolean = randomLook !== null;

  function roll(): void {
    onRollRandom(randomCharacterAppearance());
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold">How does {name} look?</h2>
        <p className="text-sm text-muted-foreground">
          Start from a ready-made character or let the dice decide. You can
          change every detail later in the Character Editor.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto]">
        <div className="grid grid-cols-1 gap-3">
          {CHARACTER_APPEARANCE_PRESETS.map(
            (preset: CharacterAppearancePreset): ReactElement => (
              <LookChoiceCard
                key={preset.id}
                label={preset.name}
                description={preset.description}
                appearance={preset.appearance}
                selected={look?.kind === "preset" && look.presetId === preset.id}
                onSelect={(): void => onChoosePreset(preset)}
              />
            ),
          )}
          <LookChoiceCard
            label={RANDOM_LOOK_LABEL}
            description="Roll a random build, face, hair and outfit."
            appearance={randomLook?.appearance ?? null}
            selected={randomSelected}
            onSelect={roll}
          >
            {randomSelected && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={roll}
                className="flex w-fit flex-row items-center gap-2 hover:cursor-pointer"
              >
                <Dices className="h-4 w-4" /> Roll again
              </Button>
            )}
          </LookChoiceCard>
        </div>
        <div className="flex flex-col items-center gap-2 rounded-md border border-border bg-card p-4 md:w-56">
          <CharacterHeadshot
            appearance={look?.appearance ?? null}
            characterName={look ? name : null}
            pixelSize={96}
            className="h-48 w-48"
          />
          <p className="text-center text-sm font-medium">
            {look ? `${name} as "${look.label}"` : "Pick a look to preview it"}
          </p>
        </div>
      </div>
      <div className="flex flex-row justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="flex flex-row items-center gap-2 hover:cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button
          type="button"
          onClick={onContinue}
          disabled={look === null}
          className="flex flex-row items-center gap-2 hover:cursor-pointer"
        >
          Continue <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
