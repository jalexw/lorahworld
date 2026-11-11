// AudioSettings.ts
//
// The player's sound settings: a master volume over everything, the
// ambience's volume (the wind, rain, surf, birdsong, crickets, campfires,
// caves and thunder), the effects' (combat, items, footsteps), the music's
// (the soundtrack, `game/audio/music/`), and a mute. Volumes are stored as slider positions in [0, 1]; the audio graph's
// bus gains follow them on a squared curve, which tracks loudness more
// evenly along the slider than a straight line does. Pure.

export interface IAudioSettings {
  /** Over everything, in [0, 1]. */
  master_volume: number;
  /** The soundscape, in [0, 1]. */
  ambience_volume: number;
  /** Sound effects, in [0, 1]. */
  effects_volume: number;
  /** The soundtrack, in [0, 1]. */
  music_volume: number;
  /** Silences everything without moving the sliders. */
  muted: boolean;
}

export type AudioVolumeKey = "master_volume" | "music_volume" | "ambience_volume" | "effects_volume";

export const AUDIO_VOLUME_KEYS = [
  "master_volume",
  "music_volume",
  "ambience_volume",
  "effects_volume",
] as const satisfies readonly AudioVolumeKey[];

export const AUDIO_VOLUME_LABELS: Readonly<Record<AudioVolumeKey, string>> = {
  master_volume: "Master volume",
  music_volume: "Music volume",
  ambience_volume: "Ambience volume",
  effects_volume: "Effects volume",
};

export const DEFAULT_AUDIO_SETTINGS: Readonly<IAudioSettings> = {
  master_volume: 1,
  ambience_volume: 0.8,
  effects_volume: 1,
  // Under the effects and the ambience: a soundtrack to play by, not over
  music_volume: 0.7,
  muted: false,
};

/** A stored or typed volume, clamped into [0, 1] (the default where it is not a number). */
export function clampAudioVolume(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(1, Math.max(0, value));
}

/** Settings read back from storage, every field re-checked. */
export function sanitizeAudioSettings(stored: unknown): IAudioSettings {
  const record = (typeof stored === "object" && stored !== null ? stored : {}) as Partial<
    Record<keyof IAudioSettings, unknown>
  >;
  return {
    master_volume: clampAudioVolume(record.master_volume, DEFAULT_AUDIO_SETTINGS.master_volume),
    ambience_volume: clampAudioVolume(record.ambience_volume, DEFAULT_AUDIO_SETTINGS.ambience_volume),
    effects_volume: clampAudioVolume(record.effects_volume, DEFAULT_AUDIO_SETTINGS.effects_volume),
    music_volume: clampAudioVolume(record.music_volume, DEFAULT_AUDIO_SETTINGS.music_volume),
    muted: typeof record.muted === "boolean" ? record.muted : DEFAULT_AUDIO_SETTINGS.muted,
  };
}

/** A slider position as a gain: squared, so the low end is not all near-silent jumps. */
export function volumeToGain(volume: number): number {
  const v: number = clampAudioVolume(volume, 0);
  return v * v;
}

export interface IAudioBusGains {
  master: number;
  ambience: number;
  effects: number;
  music: number;
}

/** The gains the audio graph's master, ambience, effects and music buses take from the settings. */
export function resolveAudioBusGains(settings: IAudioSettings): IAudioBusGains {
  return {
    master: settings.muted ? 0 : volumeToGain(settings.master_volume),
    ambience: volumeToGain(settings.ambience_volume),
    effects: volumeToGain(settings.effects_volume),
    music: volumeToGain(settings.music_volume),
  };
}

/**
 * Whether the soundtrack can be heard at all: with the music turned all the
 * way down, or everything muted, the music is not played (nor its synths
 * kept busy) until it can be heard again.
 */
export function isMusicAudible(settings: Pick<IAudioSettings, "music_volume" | "muted">): boolean {
  return !settings.muted && settings.music_volume > 0;
}

/** A volume as the percentage the game menu shows. */
export function formatAudioVolume(volume: number): string {
  return `${Math.round(clampAudioVolume(volume, 0) * 100)}%`;
}
