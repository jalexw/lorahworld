import { describe, expect, test } from "bun:test";
import { getLightningStrikeInSlot, getThunderDelayMs, LIGHTNING_SLOT_MS } from "@/game/world/atmosphere/lightning";
import { createFakeLiveOutput, FAKE_NOISE, sequenceRandom, type FakeLiveGain, type FakeLiveSource } from "../live-audio-test-helpers";
import type { IAmbienceListener } from "./ambience-call-playback";
import { createAmbienceSoundscape, stepAmbienceSoundscape, type AmbienceFrameView, type IAmbienceWorldProbe } from "./ambience-soundscape";

type MutableFrame = { -readonly [K in keyof AmbienceFrameView]: AmbienceFrameView[K] };

function frame(overrides: Partial<MutableFrame> = {}): MutableFrame {
  return {
    world: "overworld",
    world_seed: 99,
    atmosphere: "overworld",
    weather: "clear",
    has_world_clock: true,
    world_time_ms: 100_000,
    daylight: 0.9,
    phase: 0.08,
    precipitation: 0,
    snow: 0,
    sheltered: false,
    underwater: false,
    camera_ground: "GRASS",
    camera_ground_height: 2,
    lightning_per_minute: 0,
    elapsed: 0,
    wind: { speed: 1, gust: 0.4 },
    look: { lightning_per_minute: 0 },
    ...overrides,
  };
}

const listener: IAmbienceListener = { x: 0, y: 3, z: 0, right_x: 1, right_z: 0 };

function probe(
  campfire: { x: number; y: number; z: number } | null = null,
  fountain: { x: number; y: number; z: number } | null = null,
): IAmbienceWorldProbe & { water_asks: number } {
  return {
    water_asks: 0,
    waterSampler() {
      this.water_asks++;
      return () => null;
    },
    nearestCampfire(_x, _y, _z, out) {
      if (!campfire) {
        return false;
      }
      out.x = campfire.x;
      out.y = campfire.y;
      out.z = campfire.z;
      return true;
    },
    nearestFountain(_x, _y, _z, out) {
      if (!fountain) {
        return false;
      }
      out.x = fountain.x;
      out.y = fountain.y;
      out.z = fountain.z;
      return true;
    },
  };
}

/**
 * The one-shot sources played (the calls and the thunder): each is stopped
 * at the end of its layer, where the bed's looping sources run on until the
 * bed is let go.
 */
function oneShotSources(output: ReturnType<typeof createFakeLiveOutput>): FakeLiveSource[] {
  return [...output.context.all<FakeLiveSource>("oscillator"), ...output.context.all<FakeLiveSource>("buffer")].filter(
    (source) => source.stopped_at !== null,
  );
}

describe("stepAmbienceSoundscape", () => {
  test("stays silent while the world's clock is unknown", () => {
    const output = createFakeLiveOutput();
    const scape = createAmbienceSoundscape(output, sequenceRandom());
    for (let i = 0; i < 120; i++) {
      stepAmbienceSoundscape(scape, frame({ has_world_clock: false }), listener, probe(), 1 / 60);
    }
    expect((scape.bed.layers.wind.gain as FakeLiveGain).gain.targets()).toEqual([]);
    expect(oneShotSources(output)).toHaveLength(0);
  });

  test("brings the wind up and sings birdsong on a clear morning over grass", () => {
    const output = createFakeLiveOutput();
    const scape = createAmbienceSoundscape(output, sequenceRandom());
    for (let i = 0; i < 60 * 20; i++) {
      output.context.currentTime += 1 / 60;
      stepAmbienceSoundscape(scape, frame({ elapsed: i / 60 }), listener, probe(), 1 / 60);
    }
    expect((scape.bed.layers.wind.gain as FakeLiveGain).gain.targets().at(-1)).toBeGreaterThan(0);
    // Bird calls are sine tones played and stopped
    const birdTones = oneShotSources(output).filter((source) => source.kind === "oscillator");
    expect(birdTones.length).toBeGreaterThan(5);
  });

  test("probes the world on a throttle, not every frame", () => {
    const output = createFakeLiveOutput();
    const scape = createAmbienceSoundscape(output, sequenceRandom());
    const world = probe();
    for (let i = 0; i < 60 * 3; i++) {
      stepAmbienceSoundscape(scape, frame(), listener, world, 1 / 60);
    }
    expect(world.water_asks).toBeGreaterThanOrEqual(5);
    expect(world.water_asks).toBeLessThanOrEqual(8);
  });

  test("crackles beside a campfire", () => {
    const output = createFakeLiveOutput();
    const scape = createAmbienceSoundscape(output, sequenceRandom());
    for (let i = 0; i < 60 * 5; i++) {
      stepAmbienceSoundscape(scape, frame({ daylight: 0, phase: 0.75, camera_ground: "SAND" }), listener, probe({ x: 2, y: 3, z: 0 }), 1 / 60);
    }
    expect((scape.bed.layers.fire.gain as FakeLiveGain).gain.targets().at(-1)).toBeGreaterThan(0);
    const crackles = oneShotSources(output).filter((source) => source.buffer === FAKE_NOISE.white);
    expect(crackles.length).toBeGreaterThan(10);
  });

  test("babbles beside a fountain, and falls quiet walking away from it", () => {
    const output = createFakeLiveOutput();
    const scape = createAmbienceSoundscape(output, sequenceRandom());
    const fountainGain = (): number => (scape.bed.layers.fountain.gain as FakeLiveGain).gain.targets().at(-1) ?? 0;
    for (let i = 0; i < 60; i++) {
      stepAmbienceSoundscape(scape, frame(), listener, probe(null, { x: 1.5, y: 1, z: 0 }), 1 / 60);
    }
    expect(fountainGain()).toBeGreaterThan(0);
    for (let i = 0; i < 120; i++) {
      stepAmbienceSoundscape(scape, frame(), listener, probe(null, { x: 60, y: 1, z: 0 }), 1 / 60);
    }
    expect(fountainGain()).toBe(0);
  });

  // Deterministic with the flash: each strike's rumble starts on the audio
  // clock exactly the thunder's delay after the strike's moment
  test("schedules each strike's thunder its delay after the flash", () => {
    const output = createFakeLiveOutput();
    const scape = createAmbienceSoundscape(output, sequenceRandom());
    const start_ms = 400_000;
    const audio_start = output.context.currentTime;
    const storm = { weather: "storm", precipitation: 1.6, lightning_per_minute: 5, look: { lightning_per_minute: 5 } } as const;
    for (let ms = start_ms; ms < start_ms + 60_000; ms += 16) {
      output.context.currentTime = audio_start + (ms - start_ms) / 1000;
      stepAmbienceSoundscape(scape, frame({ ...storm, world_time_ms: ms }), listener, probe(), 0.016);
    }
    // Rumbles are the one-shot sources looping brown noise
    const rumbleStarts = new Set(
      oneShotSources(output)
        .filter((source) => source.buffer === FAKE_NOISE.brown)
        .map((source) => source.started_at!),
    );
    let expected = 0;
    for (let slot = Math.floor(start_ms / LIGHTNING_SLOT_MS) + 1; slot < Math.floor((start_ms + 59_000) / LIGHTNING_SLOT_MS); slot++) {
      const strike = getLightningStrikeInSlot(slot, 5, 99);
      if (!strike) {
        continue;
      }
      expected++;
      const due: number = audio_start + (strike.at_ms + getThunderDelayMs(strike) - start_ms) / 1000;
      // The boom (the recipe's first layer) starts right on time
      expect([...rumbleStarts].some((start) => Math.abs(start - due) < 1e-6)).toBe(true);
    }
    expect(expected).toBeGreaterThan(1);
  });

  test("no thunder without lightning", () => {
    const output = createFakeLiveOutput();
    const scape = createAmbienceSoundscape(output, sequenceRandom());
    for (let ms = 0; ms < 30_000; ms += 16) {
      stepAmbienceSoundscape(scape, frame({ world_time_ms: ms, daylight: 0, camera_ground: "STONE" }), listener, probe(), 0.016);
    }
    const brown = oneShotSources(output).filter((source) => source.buffer === FAKE_NOISE.brown);
    expect(brown).toHaveLength(0);
  });
});
