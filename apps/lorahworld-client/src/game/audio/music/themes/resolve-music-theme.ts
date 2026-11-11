// resolve-music-theme.ts
//
// A theme read into what the arranger plays from: each section's chords
// and tunes parsed out of the score notation, its mode and metre settled,
// and the whole checked — every bar of a tune filling its metre, a tune as
// long as its chords, every form naming a real section. Resolved once per
// theme and kept. Pure.

import { parseChordLine, type IScoreChord } from "../chord-notation";
import { parseScoreLine, type IScoreLine } from "../melody-notation";
import type { MusicModeId } from "../music-theory";
import type { IMusicSectionDefinition, IMusicThemeDefinition } from "./MusicThemeDefinition";
import { getMusicThemeDefinition, type MusicThemeId } from "./registry";

export interface IResolvedMusicSection {
  readonly id: string;
  readonly bars: number;
  readonly beats_per_bar: number;
  readonly mode: MusicModeId;
  readonly chords: readonly (readonly IScoreChord[])[];
  readonly melody: IScoreLine | null;
  readonly counter: IScoreLine | null;
}

export interface IResolvedMusicTheme {
  readonly id: MusicThemeId;
  readonly definition: IMusicThemeDefinition;
  readonly sections: Readonly<Record<string, IResolvedMusicSection>>;
}

/** A bar's notes may run over or fall short of the metre by no more than this (thirds of a beat). */
const BEAT_TOLERANCE = 1e-6;

function checkLine(line: IScoreLine, bars: number, beats_per_bar: number, where: string): IScoreLine {
  if (line.bars.length !== bars) {
    throw new Error(`${where} has ${line.bars.length} bars of tune over ${bars} of chords`);
  }
  line.bar_beats.forEach((beats, bar) => {
    if (Math.abs(beats - beats_per_bar) > BEAT_TOLERANCE) {
      throw new Error(`${where}, bar ${bar + 1}, holds ${beats} beats, not ${beats_per_bar}`);
    }
  });
  return line;
}

function resolveSection(theme: IMusicThemeDefinition, id: string, section: IMusicSectionDefinition, where: string): IResolvedMusicSection {
  const beats_per_bar: number = section.beats_per_bar ?? theme.beats_per_bar;
  const chords = parseChordLine(section.chords, beats_per_bar);
  return {
    id,
    bars: chords.length,
    beats_per_bar,
    mode: section.mode ?? theme.mode,
    chords,
    melody: section.melody ? checkLine(parseScoreLine(section.melody), chords.length, beats_per_bar, `${where} melody`) : null,
    counter: section.counter ? checkLine(parseScoreLine(section.counter), chords.length, beats_per_bar, `${where} counter`) : null,
  };
}

/** Read and check a theme; throws naming the bar that does not add up. */
export function resolveMusicTheme(id: MusicThemeId, definition: IMusicThemeDefinition): IResolvedMusicTheme {
  const sections: Record<string, IResolvedMusicSection> = {};
  for (const [section_id, section] of Object.entries(definition.sections)) {
    sections[section_id] = resolveSection(definition, section_id, section, `${definition.title} ${section_id}`);
  }
  for (const section_id of [...definition.calm_form, ...definition.battle_form]) {
    if (!sections[section_id]) {
      throw new Error(`${definition.title}'s form names a missing section "${section_id}"`);
    }
  }
  if (definition.calm_form.length === 0 || definition.battle_form.length === 0) {
    throw new Error(`${definition.title} needs a calm and a battle form`);
  }
  return { id, definition, sections };
}

const resolved = new Map<MusicThemeId, IResolvedMusicTheme>();

export function getResolvedMusicTheme(id: MusicThemeId): IResolvedMusicTheme {
  let theme = resolved.get(id);
  if (!theme) {
    theme = resolveMusicTheme(id, getMusicThemeDefinition(id));
    resolved.set(id, theme);
  }
  return theme;
}
