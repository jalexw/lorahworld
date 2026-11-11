import { describe, expect, test } from "bun:test";
import { fillReverbChannel, fillReverbImpulse, REVERB_PRE_DELAY_SECONDS } from "./reverb-impulse";
import { sequenceRandom } from "../live-audio-test-helpers";

const RATE = 8000;

function energy(samples: Float32Array): number {
  return samples.reduce((sum, sample) => sum + sample * sample, 0);
}

describe("the music's hall", () => {
  test("is silent through its pre-delay, then rings", () => {
    const out = new Float32Array(RATE);
    fillReverbChannel(out, RATE, sequenceRandom());
    const pre_delay: number = Math.round(REVERB_PRE_DELAY_SECONDS * RATE);
    expect(out.subarray(0, pre_delay).every((sample) => sample === 0)).toBe(true);
    expect(Math.abs(out[pre_delay + 10]!)).toBeGreaterThan(0);
  });

  test("has unit energy, dying away toward its end", () => {
    const out = new Float32Array(RATE * 2);
    fillReverbChannel(out, RATE, Math.random);
    expect(energy(out)).toBeCloseTo(1, 6);
    const quarter: number = out.length / 4;
    expect(energy(out.subarray(quarter * 3))).toBeLessThan(energy(out.subarray(0, quarter)) / 100);
  });

  test("its two ears differ, so the tail spreads wide", () => {
    const left = new Float32Array(RATE);
    const right = new Float32Array(RATE);
    fillReverbImpulse(left, right, RATE);
    expect(left.some((sample, i) => sample !== right[i])).toBe(true);
  });
});
