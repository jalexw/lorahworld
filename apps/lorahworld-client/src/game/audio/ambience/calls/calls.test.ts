import { describe, expect, test } from "bun:test";
import type { SoundEffectDefinition } from "../../SoundEffectDefinition";
import { soundEffectDurationSeconds } from "../../SoundEffectDefinition";
import { sequenceRandom } from "../../live-audio-test-helpers";
import { thunderCrackRecipe, thunderRumbleRecipe } from "../thunder/thunder-recipes";
import { AMBIENT_CALL_KINDS } from "../ambient-call-timers";
import { AMBIENT_CALLS } from "./ambient-calls";
import { BIRD_CALL_GAIN, BIRD_CALL_STYLES, birdCallRecipe } from "./bird-calls";
import { cricketChirpRecipe } from "./night-and-fire-calls";

/** Recipes the API would accept at play time: positive sweeps, attacks inside layers, gains in (0, 1]. */
function expectWellFormed(definition: SoundEffectDefinition): void {
  expect(definition.layers.length).toBeGreaterThan(0);
  for (const layer of definition.layers) {
    expect(layer.delay_seconds ?? 0).toBeGreaterThanOrEqual(0);
    expect(layer.duration_seconds).toBeGreaterThan(0);
    expect(layer.attack_seconds).toBeGreaterThanOrEqual(0);
    expect(layer.attack_seconds).toBeLessThan(layer.duration_seconds);
    expect(layer.peak_gain).toBeGreaterThan(0);
    expect(layer.peak_gain).toBeLessThanOrEqual(1);
    const sweep = layer.kind === "tone" ? layer.frequency : layer.filter_frequency;
    expect(sweep.start_hz).toBeGreaterThan(0);
    expect(sweep.end_hz).toBeGreaterThan(0);
  }
}

/** Many random draws of a recipe, at both ends of its loudness. */
function draws(build: (random: () => number, loudness: number) => SoundEffectDefinition): SoundEffectDefinition[] {
  const out: SoundEffectDefinition[] = [];
  let seed = 1;
  const random = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 60; i++) {
    out.push(build(random, i % 2 === 0 ? 1 : 0.05));
  }
  return out;
}

describe("the ambient calls", () => {
  test("every kind of call has a recipe and a placement", () => {
    for (const kind of AMBIENT_CALL_KINDS) {
      expect(AMBIENT_CALLS[kind]).toBeDefined();
    }
  });

  for (const kind of AMBIENT_CALL_KINDS) {
    test(`${kind}: every draw is well formed, short and soft`, () => {
      for (const definition of draws(AMBIENT_CALLS[kind].recipe)) {
        expectWellFormed(definition);
        expect(soundEffectDurationSeconds(definition)).toBeLessThanOrEqual(1.2);
        for (const layer of definition.layers) {
          expect(layer.peak_gain).toBeLessThanOrEqual(0.25);
        }
      }
    });
  }

  test("each bird call style sings, quieter for a distant or sparse chorus", () => {
    for (const style of BIRD_CALL_STYLES) {
      const loud = birdCallRecipe(sequenceRandom([0.99]), 1, style);
      const soft = birdCallRecipe(sequenceRandom([0.99]), 0.2, style);
      expectWellFormed(loud);
      expect(Math.max(...loud.layers.map((l) => l.peak_gain))).toBeLessThanOrEqual(BIRD_CALL_GAIN);
      expect(soft.layers[0]!.peak_gain).toBeLessThan(loud.layers[0]!.peak_gain);
    }
  });

  test("a cricket chirps in three or four very short high pulses", () => {
    const chirp = cricketChirpRecipe(sequenceRandom(), 1);
    expect(chirp.layers.length).toBeGreaterThanOrEqual(3);
    expect(chirp.layers.length).toBeLessThanOrEqual(4);
    for (const layer of chirp.layers) {
      expect(layer.kind).toBe("tone");
      expect(layer.duration_seconds).toBeLessThan(0.03);
      expect(layer.kind === "tone" && layer.frequency.start_hz).toBeGreaterThan(4000);
    }
  });

  test("thunder's crack and rumble are well formed for every distance", () => {
    for (let nearness = 0; nearness <= 1; nearness += 0.125) {
      for (const definition of draws((random, loudness) => thunderRumbleRecipe(nearness, loudness, random))) {
        expectWellFormed(definition);
        expect(soundEffectDurationSeconds(definition)).toBeLessThanOrEqual(9);
      }
      const crack = thunderCrackRecipe(nearness, 1, sequenceRandom());
      if (crack) {
        expectWellFormed(crack);
      }
    }
  });
});
