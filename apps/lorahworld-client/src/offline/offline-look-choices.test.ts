import { describe, expect, test } from "bun:test";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import CHARACTER_APPEARANCE_PRESETS from "@/lib/character-appearance-presets";
import randomCharacterAppearance from "@/lib/randomCharacterAppearance";
import {
  LAST_OFFLINE_LOOK_ID,
  SAVED_EDITOR_LOOK_ID,
  findOfflineLookChoice,
  offlineLookChoices,
} from "./offline-look-choices";

const PRESET: PlayerAppearanceDefinition = CHARACTER_APPEARANCE_PRESETS[0]!.appearance;

describe("offlineLookChoices", () => {
  test("offers the presets when the player has no look of their own", () => {
    const choices = offlineLookChoices({
      lastOfflineAppearance: null,
      savedEditorAppearance: null,
    });
    expect(choices.map((choice) => choice.label)).toEqual(
      CHARACTER_APPEARANCE_PRESETS.map((preset) => preset.name),
    );
  });

  test("lists the player's own looks first", () => {
    const last = randomCharacterAppearance();
    const saved = randomCharacterAppearance();
    const choices = offlineLookChoices({
      lastOfflineAppearance: last,
      savedEditorAppearance: saved,
    });
    expect(choices[0]?.id).toBe(LAST_OFFLINE_LOOK_ID);
    expect(choices[1]?.id).toBe(SAVED_EDITOR_LOOK_ID);
    expect(choices).toHaveLength(CHARACTER_APPEARANCE_PRESETS.length + 2);
  });

  test("does not list a look twice", () => {
    const own = randomCharacterAppearance();
    const choices = offlineLookChoices({
      lastOfflineAppearance: own,
      savedEditorAppearance: structuredClone(own),
    });
    expect(choices.filter((choice) => choice.id === SAVED_EDITOR_LOOK_ID)).toHaveLength(0);
    // Nor one that is exactly a preset
    const presetOnly = offlineLookChoices({
      lastOfflineAppearance: structuredClone(PRESET),
      savedEditorAppearance: null,
    });
    expect(presetOnly).toHaveLength(CHARACTER_APPEARANCE_PRESETS.length);
  });
});

describe("findOfflineLookChoice", () => {
  const choices = offlineLookChoices({
    lastOfflineAppearance: null,
    savedEditorAppearance: null,
  });

  test("finds the choice showing an appearance", () => {
    expect(findOfflineLookChoice(choices, structuredClone(PRESET))?.label).toBe(
      CHARACTER_APPEARANCE_PRESETS[0]!.name,
    );
  });

  test("is null for no appearance, or one that is no choice's", () => {
    expect(findOfflineLookChoice(choices, null)).toBeNull();
    expect(findOfflineLookChoice([], PRESET)).toBeNull();
  });
});
