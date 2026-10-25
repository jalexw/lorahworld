import { describe, expect, test } from "bun:test";
import { WEATHER_CONDITIONS } from "@lorahworld/common/Atmosphere";
import {
  BIRD_WEATHER,
  birdsongByTimeOfDay,
  CRICKET_HABITAT,
  CRICKET_WEATHER,
  cricketsByTimeOfDay,
  peakExposure,
  PEAK_FULL_HEIGHT,
  PEAK_START_HEIGHT,
  surfSwell,
} from "./ambience-factors";

describe("ambience factors", () => {
  test("a peak is exposed from its start height to full at its full height", () => {
    expect(peakExposure(PEAK_START_HEIGHT - 1)).toBe(0);
    expect(peakExposure(PEAK_FULL_HEIGHT + 5)).toBe(1);
    expect(peakExposure((PEAK_START_HEIGHT + PEAK_FULL_HEIGHT) / 2)).toBeCloseTo(0.5, 6);
  });

  test("every weather has a birdsong and a cricket share, storms silencing both", () => {
    for (const weather of WEATHER_CONDITIONS) {
      expect(BIRD_WEATHER[weather]).toBeGreaterThanOrEqual(0);
      expect(CRICKET_WEATHER[weather]).toBeGreaterThanOrEqual(0);
    }
    expect(BIRD_WEATHER.storm).toBe(0);
    expect(CRICKET_WEATHER.storm).toBe(0);
  });

  test("no crickets on snow, ice or bare rock", () => {
    expect(CRICKET_HABITAT.SNOW).toBeUndefined();
    expect(CRICKET_HABITAT.ICE).toBeUndefined();
    expect(CRICKET_HABITAT.STONE).toBeUndefined();
  });

  test("the birds sing by day and rest at night; the crickets the other way round", () => {
    expect(birdsongByTimeOfDay(0, 0.75)).toBe(0);
    expect(birdsongByTimeOfDay(1, 0.15)).toBeGreaterThan(0.5);
    expect(cricketsByTimeOfDay(0)).toBe(1);
    expect(cricketsByTimeOfDay(1)).toBe(0);
  });

  // The dawn chorus sits just after sunrise (phase 0), which the phase
  // wraps round to from just before it
  test("the dawn chorus is measured the short way round the day", () => {
    expect(birdsongByTimeOfDay(1, 0.04)).toBeGreaterThan(birdsongByTimeOfDay(1, 0.15));
    expect(birdsongByTimeOfDay(1, 0.99)).toBeGreaterThan(birdsongByTimeOfDay(1, 0.15));
  });

  test("the surf swells in irregular sets within [0, 1]", () => {
    const values: number[] = [];
    for (let t = 0; t < 60; t += 0.25) {
      const swell = surfSwell(t);
      expect(swell).toBeGreaterThanOrEqual(0);
      expect(swell).toBeLessThanOrEqual(1);
      values.push(swell);
    }
    expect(Math.max(...values)).toBeGreaterThan(0.7);
    expect(Math.min(...values)).toBeLessThan(0.2);
    expect(surfSwell(Number.NaN)).toBe(surfSwell(0));
  });
});
