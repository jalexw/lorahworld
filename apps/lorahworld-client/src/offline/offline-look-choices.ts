// offline-look-choices.ts
//
// The looks an offline character can be started with — pure, so the choice
// logic is tested without rendering: the look last used offline, the look
// last saved in the character editor, and the ready-made presets. (A random
// roll is the form's own business: it is not a fixed choice.)

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import CHARACTER_APPEARANCE_PRESETS from "@/lib/character-appearance-presets";

export interface OfflineLookChoice {
  id: string;
  label: string;
  description: string;
  appearance: PlayerAppearanceDefinition;
}

export const LAST_OFFLINE_LOOK_ID = "last-offline" as const;
export const SAVED_EDITOR_LOOK_ID = "saved-editor" as const;
export const RANDOM_LOOK_ID = "random" as const;

function sameAppearance(
  a: PlayerAppearanceDefinition,
  b: PlayerAppearanceDefinition,
): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export interface OfflineLookChoicesOpts {
  /** The look the last offline session was played with, if any. */
  lastOfflineAppearance: PlayerAppearanceDefinition | null;
  /** The look last saved from the character editor on this device, if any. */
  savedEditorAppearance: PlayerAppearanceDefinition | null;
}

/**
 * The fixed looks on offer, the player's own first. A look of theirs that
 * is exactly a preset (or the same as their other one) is not listed twice.
 */
export function offlineLookChoices({
  lastOfflineAppearance,
  savedEditorAppearance,
}: OfflineLookChoicesOpts): readonly OfflineLookChoice[] {
  const presets: OfflineLookChoice[] = CHARACTER_APPEARANCE_PRESETS.map(
    (preset): OfflineLookChoice => ({
      id: `preset:${preset.id}`,
      label: preset.name,
      description: preset.description,
      appearance: preset.appearance,
    }),
  );
  const own: OfflineLookChoice[] = [];
  const isListed = (appearance: PlayerAppearanceDefinition): boolean =>
    [...own, ...presets].some((choice) => sameAppearance(choice.appearance, appearance));
  if (lastOfflineAppearance && !isListed(lastOfflineAppearance)) {
    own.push({
      id: LAST_OFFLINE_LOOK_ID,
      label: "Your last look",
      description: "The look you last played offline with.",
      appearance: lastOfflineAppearance,
    });
  }
  if (savedEditorAppearance && !isListed(savedEditorAppearance)) {
    own.push({
      id: SAVED_EDITOR_LOOK_ID,
      label: "Your saved look",
      description: "The look last saved from the character editor on this device.",
      appearance: savedEditorAppearance,
    });
  }
  return [...own, ...presets];
}

/** The choice showing an appearance, or null when it is none of them (a random roll). */
export function findOfflineLookChoice(
  choices: readonly OfflineLookChoice[],
  appearance: PlayerAppearanceDefinition | null,
): OfflineLookChoice | null {
  if (!appearance) {
    return null;
  }
  return choices.find((choice) => sameAppearance(choice.appearance, appearance)) ?? null;
}
