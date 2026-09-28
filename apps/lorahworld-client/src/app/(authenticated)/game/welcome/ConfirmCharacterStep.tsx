"use client";

import type { ReactElement } from "react";
import { Button, Spinner } from "@schemavaults/ui";
import { ArrowLeft, Play } from "lucide-react";
import CharacterHeadshot from "@/components/character-headshot";
import type { LookChoice } from "./first-join-flow";
import useCreateFirstCharacter from "./useCreateFirstCharacter";

export interface ConfirmCharacterStepProps {
  name: string;
  look: LookChoice;
  onBack: () => void;
  onRejected: (reason: string) => void;
}

/** Step three: one last look, then create the character and enter the world. */
export default function ConfirmCharacterStep({
  name,
  look,
  onBack,
  onRejected,
}: ConfirmCharacterStepProps): ReactElement {
  const { create, pending } = useCreateFirstCharacter({ onRejected });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold">Ready to play?</h2>
        <p className="text-sm text-muted-foreground">
          Your character is created on the server and you are dropped into the
          world right away. You can make more characters, or change this one,
          from the Characters page any time.
        </p>
      </div>
      <div className="flex flex-row items-center gap-4 rounded-md border border-border bg-card p-4">
        <CharacterHeadshot
          appearance={look.appearance}
          characterName={name}
          pixelSize={96}
          className="h-24 w-24"
        />
        <div className="flex min-w-0 flex-col">
          <p className="truncate text-2xl font-bold">{name}</p>
          <p className="text-sm text-muted-foreground">Look: {look.label}</p>
        </div>
      </div>
      <div className="flex flex-row justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={pending}
          className="flex flex-row items-center gap-2 hover:cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button
          type="button"
          onClick={(): void => create(name, look.appearance)}
          disabled={pending}
          className="flex flex-row items-center gap-2 hover:cursor-pointer"
        >
          {pending ? <Spinner /> : <Play className="h-4 w-4" />}
          {pending ? "Creating..." : "Create character & play"}
        </Button>
      </div>
    </div>
  );
}
