import { describe, expect, test } from "bun:test";
import {
  advanceCharacterFadeProgress,
  characterFadeOpacity,
  CHARACTER_DEATH_FADE_OUT_SECONDS,
  CHARACTER_SPAWN_FADE_IN_SECONDS,
} from "./character-fade";

const durations = {
  fadeInSeconds: CHARACTER_SPAWN_FADE_IN_SECONDS,
  fadeOutSeconds: CHARACTER_DEATH_FADE_OUT_SECONDS,
};

describe("advanceCharacterFadeProgress", () => {
  test("fades in over the fade-in duration", () => {
    let progress = 0;
    progress = advanceCharacterFadeProgress(
      progress,
      1,
      CHARACTER_SPAWN_FADE_IN_SECONDS / 2,
      durations,
    );
    expect(progress).toBeCloseTo(0.5);
    progress = advanceCharacterFadeProgress(
      progress,
      1,
      CHARACTER_SPAWN_FADE_IN_SECONDS / 2,
      durations,
    );
    expect(progress).toBe(1);
  });

  test("fades out over the (slower) fade-out duration", () => {
    let progress = 1;
    progress = advanceCharacterFadeProgress(
      progress,
      0,
      CHARACTER_DEATH_FADE_OUT_SECONDS / 2,
      durations,
    );
    expect(progress).toBeCloseTo(0.5);
    // The same slice of time fades in faster than it fades out
    expect(
      advanceCharacterFadeProgress(0, 1, CHARACTER_DEATH_FADE_OUT_SECONDS / 2, durations),
    ).toBe(1);
  });

  test("never overshoots either end", () => {
    expect(advanceCharacterFadeProgress(0.9, 1, 10, durations)).toBe(1);
    expect(advanceCharacterFadeProgress(0.1, 0, 10, durations)).toBe(0);
  });

  test("holds still once it has reached its target", () => {
    expect(advanceCharacterFadeProgress(1, 1, 0.5, durations)).toBe(1);
    expect(advanceCharacterFadeProgress(0, 0, 0.5, durations)).toBe(0);
  });

  test("a reversed fade continues from where it was", () => {
    // Killed a third of the way through materializing: dissolve from there
    const partial = advanceCharacterFadeProgress(0, 1, 0.25, durations);
    expect(partial).toBeCloseTo(1 / 3);
    const reversed = advanceCharacterFadeProgress(partial, 0, 0.25, durations);
    expect(reversed).toBeLessThan(partial);
    expect(reversed).toBeGreaterThan(0);
  });

  test("a zero-length fade snaps to the target", () => {
    expect(
      advanceCharacterFadeProgress(0, 1, 0.001, {
        fadeInSeconds: 0,
        fadeOutSeconds: 0,
      }),
    ).toBe(1);
    expect(
      advanceCharacterFadeProgress(1, 0, 0.001, {
        fadeInSeconds: 0,
        fadeOutSeconds: 0,
      }),
    ).toBe(0);
  });
});

describe("characterFadeOpacity", () => {
  test("is fully transparent at 0 and opaque at 1", () => {
    expect(characterFadeOpacity(0)).toBe(0);
    expect(characterFadeOpacity(1)).toBe(1);
  });

  test("eases through the midpoint", () => {
    expect(characterFadeOpacity(0.5)).toBeCloseTo(0.5);
    // Smoothstep starts slowly: a quarter of the way in is under a quarter opaque
    expect(characterFadeOpacity(0.25)).toBeLessThan(0.25);
    expect(characterFadeOpacity(0.75)).toBeGreaterThan(0.75);
  });

  test("clamps out-of-range progress", () => {
    expect(characterFadeOpacity(-1)).toBe(0);
    expect(characterFadeOpacity(2)).toBe(1);
  });
});
