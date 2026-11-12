import { describe, expect, test } from "bun:test";
import { parseChordLine, resolveChord } from "../chord-notation";
import { getMusicInstrument } from "../instruments/registry";
import { sequenceRandom } from "../../live-audio-test-helpers";
import { ARPEGGIO_PATTERNS } from "./arpeggio-patterns";
import { BASS_PATTERNS } from "./bass-patterns";
import { HARMONY_PATTERNS } from "./harmony-patterns";
import type { IMusicNoteEvent, IMusicPatternBar, IMusicPatternVoice } from "./music-note-event";
import { PERCUSSION_PATTERNS } from "./percussion-patterns";
import { chordLadder, voiceClose } from "./voicing";

const C_MAJOR = resolveChord(parseChordLine("1", 4)[0]![0]!, 60, "ionian");
const G_MAJOR = resolveChord(parseChordLine("5", 4)[0]![0]!, 60, "ionian");

function bar(beats_per_bar: number, overrides: Partial<IMusicPatternBar> = {}): IMusicPatternBar {
  return {
    spans: [{ beat: 0, beats: beats_per_bar, chord: C_MAJOR, next: G_MAJOR }],
    beats_per_bar,
    bar_in_section: 0,
    section_bars: 4,
    tonic: 60,
    seconds_per_beat: 0.5,
    random: sequenceRandom(),
    ...overrides,
  };
}

const VOICE: IMusicPatternVoice = { layer: "arpeggio", instrument: "harp", octave: 0, velocity: 1 };

function write(pattern: (bar: IMusicPatternBar, voice: IMusicPatternVoice, out: IMusicNoteEvent[]) => void, at: IMusicPatternBar): IMusicNoteEvent[] {
  const out: IMusicNoteEvent[] = [];
  pattern(at, VOICE, out);
  return out;
}

describe("voicing", () => {
  test("the held chord sits close in one octave; the ladder climbs from the root", () => {
    expect(voiceClose(G_MAJOR, 60)).toEqual([62, 67, 71]);
    expect(chordLadder(G_MAJOR, 60)).toEqual([67, 71, 74, 79, 83, 86]);
  });
});

describe("the accompaniment patterns", () => {
  test("the harp rolls up and down the chord in quavers", () => {
    const notes = write(ARPEGGIO_PATTERNS.rolling, bar(4));
    expect(notes.map((note) => note.beat)).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]);
    expect(notes.map((note) => note.midi)).toEqual([60, 64, 67, 72, 76, 72, 67, 64]);
  });

  test("the lute strums the waltz's second and third beats, string by string", () => {
    const notes = write(ARPEGGIO_PATTERNS.offbeat_strums, bar(3));
    expect([...new Set(notes.map((note) => Math.floor(note.beat)))]).toEqual([1, 2]);
    expect(notes.filter((note) => Math.floor(note.beat) === 1)).toHaveLength(3);
  });

  test("the fight's sixteenths run up into the next section on its last bar", () => {
    const last = write(ARPEGGIO_PATTERNS.ostinato_sixteenths, bar(4, { bar_in_section: 3 }));
    expect(last).toHaveLength(16);
    expect(last[15]!.midi).toBeGreaterThan(last[0]!.midi);
  });

  test("a walking bass leans into the next chord's root", () => {
    const notes = write(BASS_PATTERNS.walking, bar(4));
    expect(notes).toHaveLength(4);
    expect(Math.abs(notes[3]!.midi - (G_MAJOR.root - 12))).toBeLessThanOrEqual(1);
  });

  test("the pedal holds the tonic whatever the chord", () => {
    const notes = write(BASS_PATTERNS.pedal, bar(4, { spans: [{ beat: 0, beats: 4, chord: G_MAJOR, next: C_MAJOR }] }));
    expect(notes).toHaveLength(1);
    expect(notes[0]!.midi % 12).toBe(0);
  });

  test("brass stabs fall on one, the and of two, and four", () => {
    const beats = write(HARMONY_PATTERNS.stabs, bar(4)).map((note) => note.beat);
    expect([...new Set(beats)]).toEqual([0, 1.5, 3]);
  });
});

describe("the percussion patterns", () => {
  function drums(pattern: keyof typeof PERCUSSION_PATTERNS, at: IMusicPatternBar): IMusicNoteEvent[] {
    const out: IMusicNoteEvent[] = [];
    PERCUSSION_PATTERNS[pattern](at, 1, out);
    return out;
  }

  test("a battle section opens on a crash and the timpani tuned to the chord", () => {
    const notes = drums("battle", bar(4));
    expect(notes.some((note) => note.instrument === "cymbal" && note.beat === 0)).toBe(true);
    const timpani = notes.find((note) => note.instrument === "timpani")!;
    expect(timpani.midi % 12).toBe(C_MAJOR.root % 12);
  });

  test("its last bar fills on the toms and swells to crest on the next downbeat", () => {
    const at = bar(4, { bar_in_section: 3, seconds_per_beat: 0.4 });
    const notes = drums("battle", at);
    expect(notes.filter((note) => note.instrument === "tom" && note.beat >= 2)).toHaveLength(8);
    const swell = notes.find((note) => note.instrument === "cymbal_swell")!;
    const crest_beat: number = swell.beat + getMusicInstrument("cymbal_swell").envelope.attack_seconds / at.seconds_per_beat;
    expect(crest_beat).toBeCloseTo(4, 9);
  });

  test("a swell longer than a quick bar is left out rather than started before it", () => {
    const notes = drums("battle", bar(4, { bar_in_section: 3, seconds_per_beat: 0.3 }));
    expect(notes.some((note) => note.instrument === "cymbal_swell")).toBe(false);
    expect(notes.every((note) => note.beat >= 0 && note.beat < 4)).toBe(true);
  });

  test("every pattern keeps its hits inside the bar, in three time and in four", () => {
    for (const pattern of Object.keys(PERCUSSION_PATTERNS) as (keyof typeof PERCUSSION_PATTERNS)[]) {
      for (const beats of [3, 4]) {
        for (const bar_in_section of [0, 1, 3]) {
          for (const note of drums(pattern, bar(beats, { bar_in_section }))) {
            expect(note.beat).toBeGreaterThanOrEqual(0);
            expect(note.beat).toBeLessThan(beats);
            expect(note.layer).toBe("percussion");
          }
        }
      }
    }
  });
});
