import { beforeEach, describe, expect, test } from "bun:test";
import useAudioSettingsStore from "./useAudioSettingsStore";
import { DEFAULT_AUDIO_SETTINGS } from "@/lib/AudioSettings";

describe("useAudioSettingsStore", () => {
  beforeEach(() => {
    useAudioSettingsStore.setState({ ...DEFAULT_AUDIO_SETTINGS });
  });

  test("starts at the default settings", () => {
    const { master_volume, ambience_volume, effects_volume, music_volume, muted } = useAudioSettingsStore.getState();
    expect({ master_volume, ambience_volume, effects_volume, music_volume, muted }).toEqual({ ...DEFAULT_AUDIO_SETTINGS });
  });

  test("stores each volume the player sets, clamped", () => {
    const { setVolume } = useAudioSettingsStore.getState();
    setVolume("ambience_volume", 0.35);
    setVolume("effects_volume", 4);
    setVolume("master_volume", -2);
    setVolume("music_volume", 0.4);
    const state = useAudioSettingsStore.getState();
    expect(state.music_volume).toBe(0.4);
    expect(state.ambience_volume).toBe(0.35);
    expect(state.effects_volume).toBe(1);
    expect(state.master_volume).toBe(0);
  });

  test("ignores a volume that is not a number", () => {
    useAudioSettingsStore.getState().setVolume("master_volume", 0.6);
    useAudioSettingsStore.getState().setVolume("master_volume", Number.NaN);
    expect(useAudioSettingsStore.getState().master_volume).toBe(0.6);
  });

  test("mutes and unmutes", () => {
    useAudioSettingsStore.getState().setMuted(true);
    expect(useAudioSettingsStore.getState().muted).toBe(true);
    useAudioSettingsStore.getState().setMuted(false);
    expect(useAudioSettingsStore.getState().muted).toBe(false);
  });

  test("notifies subscribers (the audio graph) of every change", () => {
    const seen: number[] = [];
    const unsubscribe = useAudioSettingsStore.subscribe((state) => seen.push(state.effects_volume));
    useAudioSettingsStore.getState().setVolume("effects_volume", 0.5);
    unsubscribe();
    expect(seen).toEqual([0.5]);
  });
});
