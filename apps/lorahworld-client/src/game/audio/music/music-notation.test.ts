import { describe, expect, test } from "bun:test";
import { parseScoreLine } from "./melody-notation";
import { parseChordLine, resolveChord } from "./chord-notation";
import { degreeToMidi, midiToHz, scaleStepToMidi } from "./music-theory";

describe("music theory", () => {
  test("A4 is 440 Hz and an octave doubles it", () => {
    expect(midiToHz(69)).toBe(440);
    expect(midiToHz(81)).toBeCloseTo(880, 9);
  });

  test("scale degrees follow the mode, across octaves both ways", () => {
    // D mixolydian: D E F# G A B C
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((degree) => degreeToMidi(62, "mixolydian", degree))).toEqual([
      62, 64, 66, 67, 69, 71, 72, 74,
    ]);
    // The step below the tonic is the mode's seventh, an octave down
    expect(scaleStepToMidi(62, "mixolydian", -1)).toBe(60);
    expect(scaleStepToMidi(64, "phrygian", 1)).toBe(65);
    expect(scaleStepToMidi(60, "harmonic_minor", 6)).toBe(71);
    expect(scaleStepToMidi(60, "harmonic_minor", 1, -1)).toBe(61);
  });
});

describe("the score notation", () => {
  test("reads degrees, lengths, dots, octave marks, accidentals and rests", () => {
    const line = parseScoreLine("1q. 2e #4h | 5'e 3,e rq b7h");
    expect(line.bar_beats).toEqual([4, 4]);
    expect(line.bars[0]).toEqual([
      { beat: 0, beats: 1.5, step: 0, accidental: 0 },
      { beat: 1.5, beats: 0.5, step: 1, accidental: 0 },
      { beat: 2, beats: 2, step: 3, accidental: 1 },
    ]);
    expect(line.bars[1]).toEqual([
      { beat: 0, beats: 0.5, step: 11, accidental: 0 },
      { beat: 0.5, beats: 0.5, step: -5, accidental: 0 },
      { beat: 2, beats: 2, step: 6, accidental: -1 },
    ]);
  });

  test("a hold carries the note before it on, over the bar line", () => {
    const line = parseScoreLine("1h 5h | -q 3q 1h");
    expect(line.bars[0]![1]).toEqual({ beat: 2, beats: 3, step: 4, accidental: 0 });
    expect(line.bars[1]!.map((note) => note.beat)).toEqual([1, 2]);
    expect(line.bar_beats).toEqual([4, 4]);
  });

  test("triplets add up to their beat", () => {
    expect(parseScoreLine("1t 2t 3t 5h.").bar_beats[0]).toBeCloseTo(4, 9);
  });

  test("an unreadable token, or a hold after a rest, is an error", () => {
    expect(() => parseScoreLine("1x")).toThrow();
    expect(() => parseScoreLine("rq -q")).toThrow();
  });
});

function firstChord(source: string) {
  return parseChordLine(source, 4)[0]![0]!;
}

describe("the chord notation", () => {
  test("shares a bar evenly among its chords", () => {
    const bars = parseChordLine("1 | 4 5", 4);
    expect(bars[0]!.map((chord) => [chord.beat, chord.beats])).toEqual([[0, 4]]);
    expect(bars[1]!.map((chord) => [chord.beat, chord.beats])).toEqual([
      [0, 2],
      [2, 2],
    ]);
  });

  test("a chord is the mode's own triad on its root unless a quality says otherwise", () => {
    // D dorian's IV is G major — the mode's signature
    expect(resolveChord(firstChord("4"), 62, "dorian").tones).toEqual([67, 71, 74]);
    // A aeolian's v made major: E G# B
    expect(resolveChord(firstChord("5:M"), 69, "aeolian").tones).toEqual([76, 80, 83]);
    // The Neapolitan D-flat in C minor
    expect(resolveChord(firstChord("b2:M"), 60, "harmonic_minor").tones).toEqual([61, 65, 68]);
  });

  test("sevenths, suspensions and a bass under another degree", () => {
    expect(resolveChord(firstChord("5:7"), 60, "ionian").tones).toEqual([67, 71, 74, 77]);
    expect(resolveChord(firstChord("1:s4"), 60, "ionian").tones).toEqual([60, 65, 67]);
    const slash = resolveChord(firstChord("1/5"), 60, "ionian");
    expect(slash.root).toBe(60);
    expect(slash.bass).toBe(55);
  });

  test("an unreadable chord is an error", () => {
    expect(() => parseChordLine("9", 4)).toThrow();
    expect(() => parseChordLine("1 | ", 4)).toThrow();
  });
});
