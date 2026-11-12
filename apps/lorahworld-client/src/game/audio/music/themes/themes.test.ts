import { describe, expect, test } from "bun:test";
import { arrangeMusicBar } from "../arrange-music-bar";
import { MUSIC_INSTRUMENTS } from "../instruments/registry";
import type { IMusicNoteEvent } from "../patterns/music-note-event";
import { MUSIC_SETTINGS, MUSIC_SETTING_THEMES } from "../music-setting";
import { sequenceRandom } from "../../live-audio-test-helpers";
import { MUSIC_TIERS } from "./MusicThemeDefinition";
import { MUSIC_THEME_IDS, MUSIC_THEMES } from "./registry";
import { getResolvedMusicTheme, resolveMusicTheme } from "./resolve-music-theme";

/** Every bar of every section of a theme, arranged at a tier. */
function arrangeAll(id: (typeof MUSIC_THEME_IDS)[number], tier: (typeof MUSIC_TIERS)[number]) {
  const theme = getResolvedMusicTheme(id);
  const bars: { section: string; beats_per_bar: number; notes: IMusicNoteEvent[] }[] = [];
  for (const section of Object.values(theme.sections)) {
    for (let bar = 0; bar < section.bars; bar++) {
      const notes: IMusicNoteEvent[] = [];
      arrangeMusicBar(theme, { section_id: section.id, bar_in_section: bar, tier }, 60 / theme.definition.tempo[tier], sequenceRandom(), notes);
      bars.push({ section: section.id, beats_per_bar: section.beats_per_bar, notes });
    }
  }
  return bars;
}

describe("the soundtrack's themes", () => {
  test("every theme reads through: each tune fills its metre bar by bar, each form names real sections", () => {
    for (const id of MUSIC_THEME_IDS) {
      expect(() => resolveMusicTheme(id, MUSIC_THEMES[id])).not.toThrow();
    }
  });

  test("a tune that does not fill its bar is caught, naming the bar", () => {
    const theme = MUSIC_THEMES.greenwold_morning;
    const broken = { ...theme, sections: { ...theme.sections, a: { chords: "1 | 4", melody: "1h 5h | 1h 5q" } } };
    expect(() => resolveMusicTheme("greenwold_morning", broken)).toThrow(/bar 2/);
  });

  test("every place has a theme", () => {
    for (const setting of MUSIC_SETTINGS) {
      expect(MUSIC_THEME_IDS).toContain(MUSIC_SETTING_THEMES[setting].theme);
    }
  });

  test("every theme climbs in tempo from calm to battle, and has a tune in every calm and battle form", () => {
    for (const id of MUSIC_THEME_IDS) {
      const theme = getResolvedMusicTheme(id);
      const { tempo, calm_form, battle_form } = theme.definition;
      expect(tempo.calm).toBeLessThan(tempo.stirring);
      expect(tempo.stirring).toBeLessThan(tempo.battle);
      expect(calm_form.some((section) => theme.sections[section]!.melody !== null)).toBe(true);
      expect(battle_form.every((section) => theme.sections[section]!.melody !== null)).toBe(true);
    }
  });

  test("every bar of every theme arranges into playable notes in every tier", () => {
    for (const id of MUSIC_THEME_IDS) {
      for (const tier of MUSIC_TIERS) {
        for (const bar of arrangeAll(id, tier)) {
          for (const note of bar.notes) {
            expect(MUSIC_INSTRUMENTS[note.instrument]).toBeDefined();
            expect(Number.isFinite(note.midi)).toBe(true);
            // From the war drum's low A to the bells' highest glint
            expect(note.midi).toBeGreaterThanOrEqual(28);
            expect(note.midi).toBeLessThanOrEqual(100);
            expect(note.velocity).toBeGreaterThan(0);
            expect(note.velocity).toBeLessThanOrEqual(1);
            expect(note.beat).toBeGreaterThanOrEqual(0);
            expect(note.beat).toBeLessThan(bar.beats_per_bar);
            expect(note.beats).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  // The tune sits where its instrument sings: no flute growling, no horn shrieking
  test("every tune stays in a singing register", () => {
    for (const id of MUSIC_THEME_IDS) {
      for (const tier of MUSIC_TIERS) {
        const tune = arrangeAll(id, tier).flatMap((bar) => bar.notes.filter((note) => note.layer === "melody"));
        for (const note of tune) {
          expect(note.midi).toBeGreaterThanOrEqual(50);
          expect(note.midi).toBeLessThanOrEqual(91);
        }
      }
    }
  });

  test("a fight brings the drums in, and a calm overworld has none", () => {
    for (const id of MUSIC_THEME_IDS) {
      const battle = arrangeAll(id, "battle").flatMap((bar) => bar.notes);
      expect(battle.some((note) => note.layer === "percussion")).toBe(true);
    }
    const meadow = arrangeAll("greenwold_morning", "calm").flatMap((bar) => bar.notes);
    expect(meadow.some((note) => note.layer === "percussion")).toBe(false);
  });

  test("a battle bar is busier than a calm one", () => {
    for (const id of MUSIC_THEME_IDS) {
      const theme = getResolvedMusicTheme(id);
      const per_beat = (tier: (typeof MUSIC_TIERS)[number], form: readonly string[]): number => {
        const bars = arrangeAll(id, tier).filter((bar) => form.includes(bar.section));
        const notes = bars.reduce((sum, bar) => sum + bar.notes.length, 0);
        const beats = bars.reduce((sum, bar) => sum + bar.beats_per_bar, 0);
        return notes / beats;
      };
      expect(per_beat("battle", theme.definition.battle_form)).toBeGreaterThan(per_beat("calm", theme.definition.calm_form));
    }
  });
});
