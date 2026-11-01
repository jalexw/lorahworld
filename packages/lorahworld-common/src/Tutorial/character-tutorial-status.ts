// character-tutorial-status.ts
//
// Where a character stands with the tutorial (the server's
// `characters.tutorial` column): `pending` until they have been through it
// — a new character, or one who left partway —, `completed` once they
// stepped through the rift at its end, and `skipped` when they went to the
// main game without it (the tutorial was disabled when they first came in,
// they were sent elsewhere by an admin, or the character predates the
// tutorial). Only a pending character is ever sent into the tutorial
// world; finishing it either way is for good.

import type { z as zod } from "zod";

export const CHARACTER_TUTORIAL_STATUSES = [
  "pending",
  "completed",
  "skipped",
] as const satisfies readonly string[];

export type CharacterTutorialStatus = (typeof CHARACTER_TUTORIAL_STATUSES)[number];

/** How a pending character leaves the tutorial behind. */
export type CharacterTutorialOutcome = Exclude<CharacterTutorialStatus, "pending">;

export function isCharacterTutorialStatus(value: unknown): value is CharacterTutorialStatus {
  return (
    typeof value === "string" &&
    (CHARACTER_TUTORIAL_STATUSES as readonly string[]).includes(value)
  );
}

export function createCharacterTutorialStatusSchema(z: typeof zod) {
  return z.enum(CHARACTER_TUTORIAL_STATUSES);
}

/** Whether the character is done with the tutorial (finished or skipped). */
export function hasLeftTutorial(status: CharacterTutorialStatus): boolean {
  return status !== "pending";
}
