import { describe, expect, test } from "bun:test";
import {
  getLightningFlash,
  getLightningStrikeInSlot,
  getThunderDelayMs,
  LIGHTNING_MAX_DISTANCE,
  LIGHTNING_MIN_DISTANCE,
  LIGHTNING_SLOT_MS,
  type ILightningStrike,
} from "@/game/world/atmosphere/lightning";
import { soundEffectDurationSeconds } from "../../SoundEffectDefinition";
import { sequenceRandom } from "../../live-audio-test-helpers";
import {
  collectThunderStrikes,
  createThunderTracker,
  thunderArrivesIn,
  thunderNearness,
  thunderPan,
} from "./thunder-schedule";
import { THUNDER_CRACK_NEARNESS, thunderCrackRecipe, thunderLoudness, thunderRumbleRecipe } from "./thunder-recipes";

const STORM_RATE = 5;
const SEED = 1234;

/** Every strike the tracker hands out over a run of frames. */
function runStorm(from_ms: number, to_ms: number, frame_ms: number = 16, seed: number = SEED): ILightningStrike[] {
  const tracker = createThunderTracker();
  const heard: ILightningStrike[] = [];
  for (let now = from_ms; now <= to_ms; now += frame_ms) {
    heard.push(...collectThunderStrikes(tracker, "overworld", now, STORM_RATE, seed));
  }
  return heard;
}

describe("thunder's schedule", () => {
  // The thunder follows the very strikes the sky flashes for
  test("hands out exactly the strikes the lightning schedule has, each once", () => {
    const from = 600_000;
    const to = from + 10 * 60_000;
    const heard = runStorm(from, to);
    const expected: ILightningStrike[] = [];
    for (let slot = Math.floor(from / LIGHTNING_SLOT_MS); slot <= Math.floor(to / LIGHTNING_SLOT_MS); slot++) {
      const strike = getLightningStrikeInSlot(slot, STORM_RATE, SEED);
      if (strike && strike.at_ms > from && strike.at_ms <= to) {
        expected.push(strike);
      }
    }
    // The tracker looks ahead to the end of the current slot, so it may
    // know of strikes just past the last frame
    const heardUpTo = heard.filter((strike) => strike.at_ms <= to);
    expect(heardUpTo.map((s) => s.slot)).toEqual(expected.map((s) => s.slot));
    expect(new Set(heard.map((s) => s.slot)).size).toBe(heard.length);
    expect(heard.length).toBeGreaterThan(20);
    // Every strike flashes the sky at its moment
    for (const strike of heardUpTo) {
      expect(getLightningFlash(strike.at_ms + 1, STORM_RATE, SEED)).toBeGreaterThan(0);
    }
  });

  test("is the same on every client in the world (deterministic), and differs between worlds", () => {
    const a = runStorm(0, 120_000, 16).map((s) => s.at_ms);
    const b = runStorm(0, 120_000, 33).map((s) => s.at_ms);
    expect(a.slice(0, b.length)).toEqual(b.slice(0, a.length));
    const other = runStorm(0, 120_000, 16, SEED + 1).map((s) => s.at_ms);
    expect(other).not.toEqual(a);
  });

  test("hands strikes out ahead of their moment, at most a slot ahead, and nothing on most frames", () => {
    const tracker = createThunderTracker();
    let frames_with_strikes = 0;
    let frames = 0;
    for (let now = 50_000; now < 170_000; now += 16) {
      const strikes = collectThunderStrikes(tracker, "w", now, STORM_RATE, SEED);
      frames++;
      if (strikes.length > 0) {
        frames_with_strikes++;
      }
      for (const strike of strikes) {
        expect(strike.at_ms).toBeGreaterThan(now - 16);
        expect(strike.at_ms - now).toBeLessThanOrEqual(LIGHTNING_SLOT_MS);
      }
    }
    expect(frames_with_strikes).toBeLessThan(frames / 20);
  });

  test("a world swap or a jump of the clock starts afresh rather than replaying the storm", () => {
    const tracker = createThunderTracker();
    collectThunderStrikes(tracker, "a", 100_000, STORM_RATE, SEED);
    collectThunderStrikes(tracker, "a", 100_100, STORM_RATE, SEED);
    expect(collectThunderStrikes(tracker, "a", 5_000_000, STORM_RATE, SEED)).toHaveLength(0);
    expect(tracker.until_ms).toBe(5_000_000);
    collectThunderStrikes(tracker, "b", 5_000_016, STORM_RATE, SEED);
    expect(tracker.world).toBe("b");
    expect(tracker.until_ms).toBe(5_000_016);
    expect(collectThunderStrikes(tracker, "b", 1_000, STORM_RATE, SEED)).toHaveLength(0);
    expect(tracker.until_ms).toBe(1_000);
  });

  test("no strikes without lightning, but the tracker keeps up so a storm starting is not replayed", () => {
    const tracker = createThunderTracker();
    for (let now = 0; now < 30_000; now += 16) {
      expect(collectThunderStrikes(tracker, "w", now, 0, SEED)).toHaveLength(0);
    }
    expect(tracker.until_ms!).toBeGreaterThanOrEqual(30_000 - 16);
  });

  test("thunder arrives as long after the flash as the strike is far", () => {
    const strike: ILightningStrike = { slot: 1, at_ms: 1_500, heading: 0, distance: 110, brightness: 0.8, shape_seed: 1 };
    expect(thunderArrivesIn(strike, 1_500)).toBeCloseTo(getThunderDelayMs(strike) / 1000, 6);
    expect(thunderArrivesIn(strike, 1_000)).toBeCloseTo(0.5 + getThunderDelayMs(strike) / 1000, 6);
  });

  test("nearness runs from 1 at the nearest strike to 0 at the farthest", () => {
    const at = (distance: number): ILightningStrike => ({ slot: 0, at_ms: 0, heading: 0, distance, brightness: 1, shape_seed: 0 });
    expect(thunderNearness(at(LIGHTNING_MIN_DISTANCE))).toBe(1);
    expect(thunderNearness(at(LIGHTNING_MAX_DISTANCE))).toBe(0);
  });

  test("thunder comes from the side the bolt fell on", () => {
    const east: ILightningStrike = { slot: 0, at_ms: 0, heading: 0, distance: 50, brightness: 1, shape_seed: 0 };
    // Facing north (-z), the right hand points east (+x)
    expect(thunderPan(east, 1, 0)).toBeCloseTo(1, 6);
    expect(thunderPan(east, -1, 0)).toBeCloseTo(-1, 6);
    expect(thunderPan({ ...east, heading: Math.PI / 2 }, 1, 0)).toBeCloseTo(0, 6);
  });
});

describe("thunder's recipes", () => {
  test("near strikes crack before they boom; far ones only rumble, longer and slower", () => {
    expect(thunderCrackRecipe(1, 1, sequenceRandom())).not.toBeNull();
    expect(thunderCrackRecipe(THUNDER_CRACK_NEARNESS - 0.01, 1, sequenceRandom())).toBeNull();
    const near = thunderRumbleRecipe(1, 1, sequenceRandom());
    const far = thunderRumbleRecipe(0, 1, sequenceRandom());
    expect(far.layers[0]!.attack_seconds).toBeGreaterThan(near.layers[0]!.attack_seconds);
    expect(soundEffectDurationSeconds(far)).toBeGreaterThan(soundEffectDurationSeconds(near) - 0.5);
    const lowpass = (definition: typeof near): number =>
      definition.layers[0]!.kind === "noise" ? definition.layers[0]!.filter_frequency.start_hz : 0;
    expect(lowpass(far)).toBeLessThan(lowpass(near));
  });

  test("nearer thunder is louder, and a fading storm's quieter", () => {
    expect(thunderLoudness(1, 1)).toBe(1);
    expect(thunderLoudness(0, 1)).toBeLessThan(thunderLoudness(1, 1));
    expect(thunderLoudness(1, 0.5)).toBeCloseTo(0.5, 6);
    expect(thunderLoudness(1, 0)).toBe(0);
  });
});
