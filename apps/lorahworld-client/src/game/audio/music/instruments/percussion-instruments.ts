// percussion-instruments.ts
//
// The soundtrack's drums: the timpani (tuned to the chord's root), a frame
// drum's soft thump for the travelling tunes, a tom, the deep war drum of
// the Demon King's hall, a tabor's snare, a shaker, and the cymbals — a
// crash and the swell that rises into a fight. Skins are a sine falling in
// pitch under a breath of filtered noise; the shakers and cymbals are noise
// alone.

import type { IMusicInstrumentDefinition } from "./MusicInstrumentDefinition";

export const PERCUSSION_INSTRUMENTS = {
  timpani: {
    display_name: "Timpani",
    partials: [
      { waveform: "sine", ratio: 1, gain: 1 },
      { waveform: "sine", ratio: 1.5, gain: 0.35 },
      { waveform: "sine", ratio: 2, gain: 0.18 },
    ],
    envelope: { attack_seconds: 0.004, decay_seconds: 1.6, sustain_level: 0, release_seconds: 0 },
    gain: 0.3,
    filter: { type: "lowpass", peak_ratio: 8, sustain_ratio: 3, decay_seconds: 0.25, max_hz: 2000 },
    pitch_drop: { ratio: 1.12, seconds: 0.06 },
    noise: { color: "pink", filter_type: "lowpass", hz: 600, q: 0.7, gain: 0.4, attack_seconds: 0.002, decay_seconds: 0.07 },
  },
  frame_drum: {
    display_name: "Frame drum",
    partials: [
      { waveform: "sine", ratio: 1, gain: 1 },
      { waveform: "triangle", ratio: 1.6, gain: 0.25 },
    ],
    envelope: { attack_seconds: 0.002, decay_seconds: 0.32, sustain_level: 0, release_seconds: 0 },
    gain: 0.3,
    pitch_drop: { ratio: 1.7, seconds: 0.04 },
    noise: { color: "pink", filter_type: "bandpass", hz: 1100, q: 0.9, gain: 0.5, attack_seconds: 0.001, decay_seconds: 0.05 },
  },
  tom: {
    display_name: "Tom",
    partials: [{ waveform: "sine", ratio: 1, gain: 1 }],
    envelope: { attack_seconds: 0.002, decay_seconds: 0.45, sustain_level: 0, release_seconds: 0 },
    gain: 0.24,
    pitch_drop: { ratio: 1.5, seconds: 0.05 },
    noise: { color: "pink", filter_type: "bandpass", hz: 1400, q: 1, gain: 0.35, attack_seconds: 0.001, decay_seconds: 0.04 },
  },
  war_drum: {
    display_name: "War drum",
    partials: [
      { waveform: "sine", ratio: 1, gain: 1 },
      { waveform: "sine", ratio: 1.48, gain: 0.2 },
    ],
    envelope: { attack_seconds: 0.003, decay_seconds: 0.9, sustain_level: 0, release_seconds: 0 },
    gain: 0.34,
    pitch_drop: { ratio: 1.9, seconds: 0.07 },
    noise: { color: "pink", filter_type: "lowpass", hz: 900, q: 0.7, gain: 0.55, attack_seconds: 0.001, decay_seconds: 0.08 },
  },
  snare: {
    display_name: "Tabor",
    partials: [{ waveform: "triangle", ratio: 1, gain: 1 }],
    envelope: { attack_seconds: 0.001, decay_seconds: 0.16, sustain_level: 0, release_seconds: 0 },
    gain: 0.12,
    pitch_drop: { ratio: 1.4, seconds: 0.03 },
    noise: { color: "white", filter_type: "bandpass", hz: 3200, q: 0.7, gain: 1.6, attack_seconds: 0.001, decay_seconds: 0.17 },
  },
  shaker: {
    display_name: "Shaker",
    partials: [],
    envelope: { attack_seconds: 0.012, decay_seconds: 0.06, sustain_level: 0, release_seconds: 0 },
    gain: 0.09,
    noise: { color: "white", filter_type: "highpass", hz: 7000, q: 0.7, gain: 1, attack_seconds: 0.012, decay_seconds: 0.06 },
  },
  cymbal: {
    display_name: "Cymbal",
    partials: [],
    envelope: { attack_seconds: 0.002, decay_seconds: 1.8, sustain_level: 0, release_seconds: 0 },
    gain: 0.06,
    noise: { color: "white", filter_type: "highpass", hz: 4000, q: 0.5, gain: 1, attack_seconds: 0.002, decay_seconds: 1.8 },
  },
  cymbal_swell: {
    display_name: "Cymbal swell",
    partials: [],
    envelope: { attack_seconds: 1.4, decay_seconds: 0.5, sustain_level: 0, release_seconds: 0 },
    gain: 0.07,
    noise: { color: "white", filter_type: "highpass", hz: 5000, q: 0.5, gain: 1, attack_seconds: 1.4, decay_seconds: 0.5 },
  },
} as const satisfies Record<string, IMusicInstrumentDefinition>;
