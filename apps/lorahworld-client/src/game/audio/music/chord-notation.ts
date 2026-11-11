// chord-notation.ts
//
// A theme's harmony, written like its tunes (`melody-notation.ts`): bars
// split by `|`, each bar's chords by spaces sharing the bar evenly. A chord
// is the scale degree of its root (`1`–`7`, sharpened or flattened: `b2`),
// diatonic to the mode unless a quality follows a colon — `:M` major, `:m`
// minor, `:d` diminished, `:s4` / `:s2` suspended, `:7` with its seventh —
// and optionally over another bass degree (`1/5`). `"1 | 7 | 4 5 | 1"` is
// one chord a bar but two in the third. Resolving one against the theme's
// tonic and mode gives the MIDI notes the patterns voice. Pure.

import { scaleStepToMidi, type MusicModeId } from "./music-theory";

export interface IScoreChord {
  /** Beats into the bar. */
  readonly beat: number;
  readonly beats: number;
  /** Scale step of the root from the tonic (0 = degree 1). */
  readonly root_step: number;
  readonly root_accidental: number;
  /** A quality overriding the mode's own triad on that root. */
  readonly quality: "diatonic" | "major" | "minor" | "diminished" | "sus4" | "sus2";
  readonly seventh: boolean;
  /** The bass degree's step, when the chord is over another note. */
  readonly bass_step: number | null;
}

/** A chord resolved to notes: its root, the chord's tones (ascending from the root, within an octave and a half), and its bass. */
export interface IResolvedChord {
  readonly root: number;
  readonly tones: readonly number[];
  readonly bass: number;
}

const CHORD_PATTERN = /^([#b]?)([1-7])((?::(?:M|m|d|s4|s2|7))*)(?:\/([1-7]))?$/;

const QUALITY_BY_FLAG: Readonly<Record<string, IScoreChord["quality"]>> = {
  M: "major",
  m: "minor",
  d: "diminished",
  s4: "sus4",
  s2: "sus2",
};

const QUALITY_INTERVALS: Readonly<Record<Exclude<IScoreChord["quality"], "diatonic">, readonly number[]>> = {
  major: [0, 4, 7],
  minor: [0, 3, 7],
  diminished: [0, 3, 6],
  sus4: [0, 5, 7],
  sus2: [0, 2, 7],
};

function parseChord(token: string, beat: number, beats: number): IScoreChord {
  const match = CHORD_PATTERN.exec(token);
  if (!match) {
    throw new Error(`Unreadable chord "${token}"`);
  }
  const [, accidental, degree, flag_source, bass] = match;
  const flags: string[] = flag_source!.split(":").filter((flag) => flag.length > 0);
  const quality_flag: string | undefined = flags.find((flag) => flag in QUALITY_BY_FLAG);
  return {
    beat,
    beats,
    root_step: Number(degree) - 1,
    root_accidental: accidental === "#" ? 1 : accidental === "b" ? -1 : 0,
    quality: quality_flag ? QUALITY_BY_FLAG[quality_flag]! : "diatonic",
    seventh: flags.includes("7"),
    bass_step: bass ? Number(bass) - 1 : null,
  };
}

/** Parse a theme's chord line into its bars of chords; throws on an unreadable chord. */
export function parseChordLine(source: string, beats_per_bar: number): readonly (readonly IScoreChord[])[] {
  return source.split("|").map((bar_source) => {
    const tokens: string[] = bar_source.trim().split(/\s+/).filter((part) => part.length > 0);
    if (tokens.length === 0) {
      throw new Error(`An empty bar of chords in "${source}"`);
    }
    const beats: number = beats_per_bar / tokens.length;
    return tokens.map((token, index) => parseChord(token, index * beats, beats));
  });
}

/** The chord's notes with its root in the tonic's octave (or just above it). */
export function resolveChord(chord: IScoreChord, tonic_midi: number, mode: MusicModeId): IResolvedChord {
  const root: number = scaleStepToMidi(tonic_midi, mode, chord.root_step, chord.root_accidental);
  let tones: number[];
  if (chord.quality === "diatonic") {
    tones = [0, 2, 4].map((offset) => scaleStepToMidi(tonic_midi, mode, chord.root_step + offset, chord.root_accidental));
    if (chord.seventh) {
      tones.push(scaleStepToMidi(tonic_midi, mode, chord.root_step + 6, chord.root_accidental));
    }
  } else {
    tones = QUALITY_INTERVALS[chord.quality].map((interval) => root + interval);
    if (chord.seventh) {
      tones.push(root + 10);
    }
  }
  const bass: number =
    chord.bass_step === null ? root : scaleStepToMidi(tonic_midi, mode, chord.bass_step - (chord.bass_step > chord.root_step ? 7 : 0));
  return { root, tones, bass };
}
