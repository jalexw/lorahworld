import { describe, expect, test } from "bun:test";
import {
  createFakeMusicOutput,
  type FakeLiveFilter,
  type FakeLiveGain,
  type FakeLiveSource,
} from "../../live-audio-test-helpers";
import { midiToHz } from "../music-theory";
import { MUSIC_INSTRUMENT_IDS, MUSIC_INSTRUMENTS } from "./registry";
import { musicNoteEnd, scheduleMusicNote } from "./schedule-music-note";
import { isStruckInstrument } from "./MusicInstrumentDefinition";
import { buildVibratoCurve, VIBRATO_CURVE_RATE, vibratoSpan } from "./vibrato-curve";

function play(instrument: keyof typeof MUSIC_INSTRUMENTS, midi: number, seconds: number, velocity: number = 1) {
  const output = createFakeMusicOutput();
  const end = scheduleMusicNote({
    context: output.context,
    destination: output.music,
    noise: output.noise,
    definition: MUSIC_INSTRUMENTS[instrument],
    midi,
    velocity,
    start: 20,
    seconds,
    random: () => 0.5,
  });
  return { output, end, context: output.context };
}

describe("scheduleMusicNote", () => {
  test("a harp's pluck rings away on its own, whatever the written length", () => {
    const { end, context, output } = play("harp", 62, 0.25);
    const harp = MUSIC_INSTRUMENTS.harp;
    expect(end).toBeCloseTo(20 + harp.envelope.attack_seconds + harp.envelope.decay_seconds, 9);
    const oscillators = context.all<FakeLiveSource>("oscillator");
    expect(oscillators).toHaveLength(harp.partials.length);
    expect(oscillators.map((oscillator) => oscillator.frequency.events[0]!.value)).toEqual(
      harp.partials.map((partial) => midiToHz(62) * partial.ratio),
    );
    for (const oscillator of oscillators) {
      expect(oscillator.started_at).toBe(20);
      expect(oscillator.stopped_at).toBe(end);
    }
    const amp = context.all<FakeLiveGain>("gain").find((gain) => gain.connected_to.includes(output.music))!;
    expect(amp.gain.events.map((event) => event.method)).toEqual(["set", "linear", "exponential"]);
  });

  test("a flute holds its note, then releases it; its vibrato swells in after the attack", () => {
    const { end, context, output } = play("flute", 74, 1);
    const flute = MUSIC_INSTRUMENTS.flute;
    expect(end).toBeCloseTo(21 + flute.envelope.release_seconds, 9);
    const amp = context
      .all<FakeLiveGain>("gain")
      .find((gain) => gain.connected_to.includes(output.music) && gain.gain.events.length === 4)!;
    expect(amp.gain.events.map((event) => event.method)).toEqual(["set", "linear", "target", "target"]);
    expect(amp.gain.events[3]).toMatchObject({ value: 0, time: 21 });
    const curves = context
      .all<FakeLiveSource>("oscillator")
      .flatMap((oscillator) => oscillator.detune.events.filter((event) => event.method === "curve"));
    expect(curves).toHaveLength(flute.partials.length);
    expect(curves[0]!.time).toBeCloseTo(20 + flute.vibrato.delay_seconds, 9);
    // The flute's breath: a burst of filtered noise beside the tone
    const breath = context.all<FakeLiveSource>("buffer");
    expect(breath).toHaveLength(1);
    expect(breath[0]!.buffer).toBe(output.noise.white);
  });

  test("a detuned partial is detuned in its frequency, leaving the detune free for the vibrato", () => {
    const { context } = play("strings", 69, 1);
    const frequencies = context.all<FakeLiveSource>("oscillator").map((oscillator) => oscillator.frequency.events[0]!.value);
    expect(frequencies[0]).toBeCloseTo(440 * 2 ** (-6 / 1200), 6);
    expect(frequencies[1]).toBeCloseTo(440 * 2 ** (6 / 1200), 6);
  });

  test("a drum's skin falls from above its pitch", () => {
    const { context } = play("timpani", 45, 0.25);
    const [fundamental] = context.all<FakeLiveSource>("oscillator");
    const drop = MUSIC_INSTRUMENTS.timpani.pitch_drop;
    expect(fundamental!.frequency.events[0]!.value).toBeCloseTo(midiToHz(45) * drop.ratio, 6);
    expect(fundamental!.frequency.events[1]).toMatchObject({ method: "exponential", time: 20 + drop.seconds });
  });

  test("a louder note opens its filter further", () => {
    const opened = (velocity: number): number =>
      play("lute", 60, 0.5, velocity).context.all<FakeLiveFilter>("filter")[0]!.frequency.events[0]!.value;
    expect(opened(1)).toBeGreaterThan(opened(0.3));
  });

  test("a shaker is noise alone", () => {
    const { context } = play("shaker", 60, 0.25);
    expect(context.all("oscillator")).toHaveLength(0);
    expect(context.all("buffer")).toHaveLength(1);
  });

  test("a silent note builds nothing", () => {
    expect(play("horn", 60, 1, 0).context.nodes).toHaveLength(0);
  });

  test("every instrument's envelope ends after it starts, struck or held", () => {
    for (const id of MUSIC_INSTRUMENT_IDS) {
      const definition = MUSIC_INSTRUMENTS[id];
      expect(musicNoteEnd(definition, 0, 0.5)).toBeGreaterThan(0);
      if (isStruckInstrument(definition)) {
        expect(definition.envelope.decay_seconds).toBeGreaterThan(0);
      } else {
        expect(definition.envelope.release_seconds).toBeGreaterThan(0);
      }
    }
  });
});

describe("the vibrato curve", () => {
  test("swells in from nothing to its depth", () => {
    const curve = buildVibratoCurve(12, 5);
    expect(curve[0]).toBe(0);
    const peak = Math.max(...curve.subarray(VIBRATO_CURVE_RATE, VIBRATO_CURVE_RATE * 2).map(Math.abs));
    expect(peak).toBeGreaterThan(11);
    expect(peak).toBeLessThanOrEqual(12);
  });

  test("a note takes as much of it as it lasts", () => {
    const curve = buildVibratoCurve(10, 5);
    expect(vibratoSpan(curve, 1)!.seconds).toBeCloseTo(1, 9);
    expect(vibratoSpan(curve, 0)).toBeNull();
  });
});

