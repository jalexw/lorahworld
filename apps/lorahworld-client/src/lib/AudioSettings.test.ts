import { describe, expect, test } from "bun:test";
import {
  clampAudioVolume,
  DEFAULT_AUDIO_SETTINGS,
  formatAudioVolume,
  isMusicAudible,
  resolveAudioBusGains,
  sanitizeAudioSettings,
  volumeToGain,
} from "./AudioSettings";

describe("AudioSettings", () => {
  test("clamps volumes into [0, 1], falling back where they are not numbers", () => {
    expect(clampAudioVolume(0.4, 1)).toBe(0.4);
    expect(clampAudioVolume(3, 1)).toBe(1);
    expect(clampAudioVolume(-1, 1)).toBe(0);
    expect(clampAudioVolume(Number.NaN, 0.7)).toBe(0.7);
    expect(clampAudioVolume("loud", 0.7)).toBe(0.7);
  });

  test("re-checks stored settings field by field", () => {
    expect(sanitizeAudioSettings(null)).toEqual({ ...DEFAULT_AUDIO_SETTINGS });
    expect(
      sanitizeAudioSettings({ master_volume: 0.5, ambience_volume: 9, effects_volume: "x", muted: "yes" }),
    ).toEqual({
      master_volume: 0.5,
      ambience_volume: 1,
      effects_volume: DEFAULT_AUDIO_SETTINGS.effects_volume,
      music_volume: DEFAULT_AUDIO_SETTINGS.music_volume,
      muted: false,
    });
  });

  test("turns a slider into a gain on a squared curve, full at the top", () => {
    expect(volumeToGain(1)).toBe(1);
    expect(volumeToGain(0)).toBe(0);
    expect(volumeToGain(0.5)).toBeCloseTo(0.25, 10);
  });

  // The defaults leave the effects exactly as loud as they always were
  test("the default settings keep the effects at full and the ambience under them", () => {
    const gains = resolveAudioBusGains(DEFAULT_AUDIO_SETTINGS);
    expect(gains.master).toBe(1);
    expect(gains.effects).toBe(1);
    expect(gains.ambience).toBeGreaterThan(0);
    expect(gains.ambience).toBeLessThan(gains.effects);
  });

  // A settings entry saved before the soundtrack existed gets the music's default
  test("an older stored entry without a music volume gets the default one", () => {
    const settings = sanitizeAudioSettings({ master_volume: 0.9, ambience_volume: 0.5, effects_volume: 0.6, muted: false });
    expect(settings.music_volume).toBe(DEFAULT_AUDIO_SETTINGS.music_volume);
    expect(settings.master_volume).toBe(0.9);
  });

  test("the music plays under the effects by default", () => {
    const gains = resolveAudioBusGains(DEFAULT_AUDIO_SETTINGS);
    expect(gains.music).toBeGreaterThan(0);
    expect(gains.music).toBeLessThan(gains.effects);
  });

  test("mute silences the master without moving the sliders", () => {
    const gains = resolveAudioBusGains({ ...DEFAULT_AUDIO_SETTINGS, muted: true });
    expect(gains.master).toBe(0);
    expect(gains.ambience).toBeGreaterThan(0);
  });

  test("the music is only played while it can be heard", () => {
    expect(isMusicAudible(DEFAULT_AUDIO_SETTINGS)).toBe(true);
    expect(isMusicAudible({ ...DEFAULT_AUDIO_SETTINGS, music_volume: 0 })).toBe(false);
    expect(isMusicAudible({ ...DEFAULT_AUDIO_SETTINGS, muted: true })).toBe(false);
  });

  test("formats a volume as a percentage", () => {
    expect(formatAudioVolume(0.8)).toBe("80%");
    expect(formatAudioVolume(2)).toBe("100%");
  });
});
