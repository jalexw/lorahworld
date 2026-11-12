// useAudioSettingsStore.ts
//
// The player's sound settings (see `lib/AudioSettings.ts`), from the game
// menu's sound rows, persisted like the render distance. The audio graph
// subscribes to it (`audio/game-audio-graph.ts`) and glides its bus gains
// to every change, so a slider is heard as it moves without re-rendering
// anything.

import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import {
  clampAudioVolume,
  DEFAULT_AUDIO_SETTINGS,
  sanitizeAudioSettings,
  type AudioVolumeKey,
  type IAudioSettings,
} from "@/lib/AudioSettings";

export interface IAudioSettingsStore extends IAudioSettings {
  setVolume: (key: AudioVolumeKey, volume: number) => void;
  setMuted: (muted: boolean) => void;
}

/**
 * localStorage in the browser; a throwaway in-memory map where no DOM exists
 * (bun test), so the persist middleware does not warn on every write there.
 */
function audioSettingsStorage(): StateStorage {
  if (typeof localStorage !== "undefined") {
    return localStorage;
  }
  const memory = new Map<string, string>();
  return {
    getItem: (name: string): string | null => memory.get(name) ?? null,
    setItem: (name: string, value: string): void => {
      memory.set(name, value);
    },
    removeItem: (name: string): void => {
      memory.delete(name);
    },
  };
}

const useAudioSettingsStore = create<IAudioSettingsStore>()(
  persist(
    (set, get) => ({
      ...DEFAULT_AUDIO_SETTINGS,
      setVolume: (key: AudioVolumeKey, volume: number): void => {
        set({ [key]: clampAudioVolume(volume, get()[key]) } as Pick<IAudioSettings, AudioVolumeKey>);
      },
      setMuted: (muted: boolean): void => {
        set({ muted: muted === true });
      },
    }),
    {
      name: "audio-settings",
      version: 1,
      storage: createJSONStorage(audioSettingsStorage),
      partialize: (state): IAudioSettings => ({
        master_volume: state.master_volume,
        ambience_volume: state.ambience_volume,
        effects_volume: state.effects_volume,
        music_volume: state.music_volume,
        muted: state.muted,
      }),
      // A corrupted entry falls back field by field rather than blasting
      // (or silencing) the game
      merge: (persisted, current) => ({
        ...current,
        ...sanitizeAudioSettings(persisted),
      }),
    },
  ),
);

export { useAudioSettingsStore };
export default useAudioSettingsStore;
