"use client";

import type { ReactElement, ReactNode } from "react";
import { cn } from "@schemavaults/ui";
import { Check } from "lucide-react";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import CharacterHeadshot from "@/components/character-headshot";

export interface LookChoiceCardProps {
  label: string;
  description: string;
  /** Null draws the "?" placeholder (a random look not rolled yet). */
  appearance: PlayerAppearanceDefinition | null;
  selected: boolean;
  onSelect: () => void;
  /** Extra controls under the description (the random card's re-roll). */
  children?: ReactNode;
}

/** One way the new character could look, with its headshot. */
export default function LookChoiceCard({
  label,
  description,
  appearance,
  selected,
  onSelect,
  children,
}: LookChoiceCardProps): ReactElement {
  return (
    <div
      className={cn(
        "relative flex flex-col gap-3 rounded-md border p-3 text-left",
        selected ? "border-primary bg-accent" : "border-border bg-card",
      )}
    >
      <button
        type="button"
        aria-pressed={selected}
        aria-label={label}
        onClick={onSelect}
        className="flex flex-row items-center gap-3 text-left hover:cursor-pointer"
      >
        <CharacterHeadshot
          appearance={appearance}
          characterName={label}
          className="h-16 w-16"
        />
        <span className="flex min-w-0 flex-col">
          <span className="font-semibold">{label}</span>
          <span className="text-xs text-muted-foreground">{description}</span>
        </span>
      </button>
      {selected && (
        <Check
          aria-hidden="true"
          className="absolute right-3 top-3 h-4 w-4 text-primary"
        />
      )}
      {children}
    </div>
  );
}
