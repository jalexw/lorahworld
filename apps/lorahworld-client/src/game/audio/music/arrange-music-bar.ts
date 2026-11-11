// arrange-music-bar.ts
//
// One bar of a theme, as notes: the bar's chords resolved in its section's
// mode, the tune (and its double, and any counter line) from the score,
// and every accompanying part of the tier's arrangement written by its
// pattern. The performance times the notes on the audio clock. Pure (the
// randomness is passed in).

import { resolveChord, type IResolvedChord } from "./chord-notation";
import type { IScoreNote } from "./melody-notation";
import { scaleStepToMidi } from "./music-theory";
import { ARPEGGIO_PATTERNS } from "./patterns/arpeggio-patterns";
import { BASS_PATTERNS } from "./patterns/bass-patterns";
import { HARMONY_PATTERNS } from "./patterns/harmony-patterns";
import {
  pushNote,
  type IMusicChordSpan,
  type IMusicNoteEvent,
  type IMusicPatternBar,
  type MusicLayerId,
} from "./patterns/music-note-event";
import { PERCUSSION_PATTERNS } from "./patterns/percussion-patterns";
import { SPARKLE_PATTERNS } from "./patterns/sparkle-patterns";
import type { IMusicPart, MusicTier } from "./themes/MusicThemeDefinition";
import type { IResolvedMusicSection, IResolvedMusicTheme } from "./themes/resolve-music-theme";

/** Which bar of which section to play, in which tier. */
export interface IMusicBarPlan {
  readonly section_id: string;
  readonly bar_in_section: number;
  readonly tier: MusicTier;
}

/** A tune's downbeat leans a little harder than the rest of its bar. */
const TUNE_VELOCITY = 0.78;
const TUNE_DOWNBEAT_ACCENT = 0.1;

function chordSpans(theme: IResolvedMusicTheme, section: IResolvedMusicSection, bar_in_section: number): IMusicChordSpan[] {
  const { tonic } = theme.definition;
  const chords = section.chords[bar_in_section]!;
  const resolved: IResolvedChord[] = chords.map((chord) => resolveChord(chord, tonic, section.mode));
  const following: IResolvedChord = resolveChord(section.chords[(bar_in_section + 1) % section.bars]![0]!, tonic, section.mode);
  return chords.map((chord, index) => ({
    beat: chord.beat,
    beats: chord.beats,
    chord: resolved[index]!,
    next: resolved[index + 1] ?? following,
  }));
}

function playLine(
  notes: readonly IScoreNote[],
  part: IMusicPart,
  layer: MusicLayerId,
  bar: IMusicPatternBar,
  section: IResolvedMusicSection,
  out: IMusicNoteEvent[],
): void {
  const voice = { layer, instrument: part.instrument, octave: part.octave, velocity: part.velocity ?? 1 };
  for (const note of notes) {
    const midi: number = scaleStepToMidi(bar.tonic, section.mode, note.step, note.accidental) + part.octave * 12;
    pushNote(out, bar, voice, note.beat, note.beats, midi, TUNE_VELOCITY + (note.beat === 0 ? TUNE_DOWNBEAT_ACCENT : 0));
  }
}

/**
 * Write the bar's notes into `out` (appended, beats from the bar's start)
 * and return its section (the bar's length is its metre).
 */
export function arrangeMusicBar(
  theme: IResolvedMusicTheme,
  plan: IMusicBarPlan,
  seconds_per_beat: number,
  random: () => number,
  out: IMusicNoteEvent[],
): IResolvedMusicSection {
  const section: IResolvedMusicSection = theme.sections[plan.section_id]!;
  const bar: IMusicPatternBar = {
    spans: chordSpans(theme, section, plan.bar_in_section),
    beats_per_bar: section.beats_per_bar,
    bar_in_section: plan.bar_in_section,
    section_bars: section.bars,
    tonic: theme.definition.tonic,
    seconds_per_beat,
    random,
  };
  const arrangement = theme.definition.arrangements[plan.tier];
  const { melody, counter, harmony, arpeggio, bass, percussion, sparkle } = arrangement;
  if (melody && section.melody) {
    const notes = section.melody.bars[plan.bar_in_section]!;
    playLine(notes, melody, "melody", bar, section, out);
    if (melody.double) {
      playLine(notes, melody.double, "counter", bar, section, out);
    }
  }
  if (counter && section.counter) {
    playLine(section.counter.bars[plan.bar_in_section]!, counter, "counter", bar, section, out);
  }
  const voice = (layer: MusicLayerId, part: IMusicPart) => ({
    layer,
    instrument: part.instrument,
    octave: part.octave,
    velocity: part.velocity ?? 1,
  });
  if (harmony) HARMONY_PATTERNS[harmony.pattern](bar, voice("harmony", harmony), out);
  if (arpeggio) ARPEGGIO_PATTERNS[arpeggio.pattern](bar, voice("arpeggio", arpeggio), out);
  if (bass) BASS_PATTERNS[bass.pattern](bar, voice("bass", bass), out);
  if (sparkle) SPARKLE_PATTERNS[sparkle.pattern](bar, voice("sparkle", sparkle), out);
  if (percussion) PERCUSSION_PATTERNS[percussion.pattern](bar, percussion.velocity ?? 1, out);
  return section;
}
