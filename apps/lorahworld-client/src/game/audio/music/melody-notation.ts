// melody-notation.ts
//
// The compact score the themes' tunes are written in, one string per
// line of music: bars split by `|`, notes by spaces. A note is a scale
// degree of the theme's mode (`1`–`7`), optionally sharpened or flattened
// (`#4`, `b7`), raised or lowered an octave per mark (`5'`, `5,`), then a
// length — `w` a whole bar of four beats, `h` two, `q` one, `e` half a
// beat, `s` a quarter, `t` a third (a triplet) — dotted for half as long
// again (`q.`). `r` is a rest, and `-` holds the note before it on (across
// a bar line too): `1h | -q 3q 5h`. Parsed once at load and checked by the
// tests: every bar fills exactly its beats. Pure.

/** One note (or rest) of a parsed line, timed in beats from its bar's start. */
export interface IScoreNote {
  /** Beats into the bar. */
  readonly beat: number;
  /** How long it sounds, in beats (a held note's tail is folded into it). */
  readonly beats: number;
  /** Scale step from the tonic (0 = degree 1), octave marks applied. */
  readonly step: number;
  /** Semitones a sharp or a flat moves it. */
  readonly accidental: number;
}

/** A parsed line: its notes bar by bar, and each bar's length in beats. */
export interface IScoreLine {
  readonly bars: readonly (readonly IScoreNote[])[];
  readonly bar_beats: readonly number[];
}

const DURATION_BEATS: Readonly<Record<string, number>> = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25, t: 1 / 3 };

const NOTE_PATTERN = /^([#b]?)([1-7])([',]*)([whqest])(\.?)$/;
const REST_PATTERN = /^r([whqest])(\.?)$/;
const HOLD_PATTERN = /^-([whqest])(\.?)$/;

function durationOf(letter: string, dot: string): number {
  const beats: number = DURATION_BEATS[letter]!;
  return dot === "." ? beats * 1.5 : beats;
}

interface IMutableNote {
  beat: number;
  beats: number;
  step: number;
  accidental: number;
}

/** Parse a line of the score; throws on a token it cannot read (themes are checked at load). */
export function parseScoreLine(source: string): IScoreLine {
  const bars: IMutableNote[][] = [];
  const bar_beats: number[] = [];
  let last: IMutableNote | null = null;
  for (const bar_source of source.split("|")) {
    const notes: IMutableNote[] = [];
    let beat: number = 0;
    for (const token of bar_source.trim().split(/\s+/).filter((part) => part.length > 0)) {
      const note = NOTE_PATTERN.exec(token);
      if (note) {
        const [, accidental, degree, marks, letter, dot] = note;
        const octave: number = [...marks!].reduce((sum, mark) => sum + (mark === "'" ? 1 : -1), 0);
        last = {
          beat,
          beats: durationOf(letter!, dot!),
          step: Number(degree) - 1 + octave * 7,
          accidental: accidental === "#" ? 1 : accidental === "b" ? -1 : 0,
        };
        notes.push(last);
        beat += last.beats;
        continue;
      }
      const rest = REST_PATTERN.exec(token);
      if (rest) {
        beat += durationOf(rest[1]!, rest[2]!);
        last = null;
        continue;
      }
      const hold = HOLD_PATTERN.exec(token);
      if (hold && last) {
        const beats: number = durationOf(hold[1]!, hold[2]!);
        last.beats += beats;
        beat += beats;
        continue;
      }
      throw new Error(`Unreadable score token "${token}" in "${source}"`);
    }
    bars.push(notes);
    bar_beats.push(beat);
  }
  return { bars, bar_beats };
}
