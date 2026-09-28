"use client";

import type { FormEvent, ReactElement } from "react";
import { Button, Input, Label } from "@schemavaults/ui";
import { ArrowRight } from "lucide-react";

export interface CharacterNameStepProps {
  name: string;
  error: string | null;
  onNameChange: (name: string) => void;
  onSubmit: () => void;
}

/** Step one: what other players will call this character. */
export default function CharacterNameStep({
  name,
  error,
  onNameChange,
  onSubmit,
}: CharacterNameStepProps): ReactElement {
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold">What should we call you?</h2>
        <p className="text-sm text-muted-foreground">
          This is your character&apos;s name: it is what other players see over
          your head and in the chat. Names are unique across the whole server,
          3 to 32 characters.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="first-join-character-name">Character name</Label>
        <Input
          id="first-join-character-name"
          name="first-join-character-name"
          autoFocus
          autoComplete="off"
          maxLength={32}
          placeholder="e.g. Lorah"
          value={name}
          aria-invalid={error !== null}
          aria-describedby={error ? "first-join-character-name-error" : undefined}
          onChange={(event): void => onNameChange(event.target.value)}
        />
        {error && (
          <p
            id="first-join-character-name-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {error}
          </p>
        )}
      </div>
      <Button
        type="submit"
        className="flex flex-row items-center gap-2 self-end hover:cursor-pointer"
        disabled={name.trim().length === 0}
      >
        Continue <ArrowRight className="h-4 w-4" />
      </Button>
    </form>
  );
}
