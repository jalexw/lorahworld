import { describe, expect, test } from "bun:test";
import { fillNoiseLoop, NOISE_PEAK, type NoiseColor } from "./noise-buffers";
import { sequenceRandom } from "./live-audio-test-helpers";

/** A small seeded generator, so each buffer is noise-like yet repeatable. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function loop(color: NoiseColor, length: number = 48_000, fade: number = 2_400): Float32Array {
  const samples = new Float32Array(length);
  fillNoiseLoop(color, samples, fade, seeded(7));
  return samples;
}

function meanAbsStep(samples: Float32Array): number {
  let total = 0;
  for (let i = 1; i < samples.length; i++) {
    total += Math.abs(samples[i]! - samples[i - 1]!);
  }
  return total / (samples.length - 1);
}

function rms(samples: Float32Array): number {
  let total = 0;
  for (const sample of samples) {
    total += sample * sample;
  }
  return Math.sqrt(total / samples.length);
}

describe("fillNoiseLoop", () => {
  test("is deterministic for the same random source", () => {
    const a = new Float32Array(1000);
    const b = new Float32Array(1000);
    fillNoiseLoop("pink", a, 100, sequenceRandom());
    fillNoiseLoop("pink", b, 100, sequenceRandom());
    expect(Array.from(a)).toEqual(Array.from(b));
  });

  for (const color of ["white", "pink", "brown"] as const) {
    test(`${color} noise stays within full scale and is not silent`, () => {
      const samples = loop(color);
      let peak = 0;
      for (const sample of samples) {
        peak = Math.max(peak, Math.abs(sample));
      }
      expect(peak).toBeLessThanOrEqual(1);
      expect(rms(samples)).toBeGreaterThan(0.05);
    });

    // The loop's last sample runs on into its first like any two neighbours,
    // so playing it round and round never clicks at the seam
    test(`${color} noise loops seamlessly`, () => {
      const samples = loop(color);
      const seam: number = Math.abs(samples[0]! - samples[samples.length - 1]!);
      expect(seam).toBeLessThan(meanAbsStep(samples) * 4);
    });
  }

  test("pink and brown loops are normalized to the noise peak, centred on zero", () => {
    for (const color of ["pink", "brown"] as const) {
      const samples = loop(color);
      let peak = 0;
      let sum = 0;
      for (const sample of samples) {
        peak = Math.max(peak, Math.abs(sample));
        sum += sample;
      }
      expect(peak).toBeCloseTo(NOISE_PEAK, 5);
      expect(Math.abs(sum / samples.length)).toBeLessThan(1e-3);
    }
  });

  // Brown noise wanders slowly: neighbouring samples sit close together
  // against its level, far closer than white noise's do
  test("brown noise is darker than pink, and pink than white", () => {
    const smoothness = (color: NoiseColor): number => {
      const samples = loop(color);
      return meanAbsStep(samples) / rms(samples);
    };
    expect(smoothness("brown")).toBeLessThan(smoothness("pink"));
    expect(smoothness("pink")).toBeLessThan(smoothness("white"));
  });
});
