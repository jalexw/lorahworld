import { describe, expect, test } from "bun:test";
import {
  MAX_LOCOMOTION_PLAYBACK_RATE,
  MIN_LOCOMOTION_PLAYBACK_RATE,
  locomotionPhaseTime,
  locomotionPlaybackRate,
} from "./locomotion-playback";

describe("locomotionPlaybackRate", () => {
  test("plays a clip as authored at the speed it is drawn for", () => {
    expect(locomotionPlaybackRate(6.5, 6.5)).toBe(1);
  });

  test("scales the stride with the ground actually covered", () => {
    expect(locomotionPlaybackRate(4, 5)).toBeCloseTo(1.25, 10);
    expect(locomotionPlaybackRate(4, 3)).toBeCloseTo(0.75, 10);
  });

  test("clamps to the playable range", () => {
    // Setting off from rest, and a huge Speed stat
    expect(locomotionPlaybackRate(6.5, 0.2)).toBe(MIN_LOCOMOTION_PLAYBACK_RATE);
    expect(locomotionPlaybackRate(6.5, 0)).toBe(MIN_LOCOMOTION_PLAYBACK_RATE);
    expect(locomotionPlaybackRate(6.5, 60)).toBe(MAX_LOCOMOTION_PLAYBACK_RATE);
  });

  test("plays a clip without a ground speed as authored", () => {
    expect(locomotionPlaybackRate(undefined, 10)).toBe(1);
    expect(locomotionPlaybackRate(undefined, 0)).toBe(1);
  });

  test("treats unusable inputs as neutral", () => {
    expect(locomotionPlaybackRate(0, 5)).toBe(1);
    expect(locomotionPlaybackRate(-2, 5)).toBe(1);
    expect(locomotionPlaybackRate(Number.NaN, 5)).toBe(1);
    expect(locomotionPlaybackRate(4, Number.NaN)).toBe(1);
    expect(locomotionPlaybackRate(4, Number.POSITIVE_INFINITY)).toBe(1);
  });
});

describe("locomotionPhaseTime", () => {
  test("carries the stride's phase across clips of different lengths", () => {
    // Half way through a 0.7 s walk is half way through a 0.5 s jog
    expect(locomotionPhaseTime(0.35, 0.7, 0.5)).toBeCloseTo(0.25, 10);
    expect(locomotionPhaseTime(0, 0.7, 0.5)).toBe(0);
    expect(locomotionPhaseTime(0.175, 0.7, 0.44)).toBeCloseTo(0.11, 10);
  });

  test("wraps a time past the end of the outgoing cycle", () => {
    expect(locomotionPhaseTime(0.8, 0.5, 1)).toBeCloseTo(0.6, 10);
    expect(locomotionPhaseTime(-0.1, 0.5, 1)).toBeCloseTo(0.8, 10);
  });

  test("starts from the top when the inputs are unusable", () => {
    expect(locomotionPhaseTime(Number.NaN, 0.5, 1)).toBe(0);
    expect(locomotionPhaseTime(0.2, 0, 1)).toBe(0);
    expect(locomotionPhaseTime(0.2, 0.5, 0)).toBe(0);
  });
});
