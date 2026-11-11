// melodic-instruments.ts
//
// The pitched instruments of the soundtrack, in the old-world palette a
// fantasy tavern band and a small orchestra share: the harp and the lute
// that carry the arpeggios, the flute and the ocarina that sing the tunes,
// the strings (a held section, a singing lead, short bowed stabs, plucked
// pizzicato), the horn and the brass for the fights, a choir's "ooh", the
// basses (plucked and bowed) and the bells. Levels are set so a full
// battle arrangement stays under the music bus's headroom.

import type { IMusicInstrumentDefinition } from "./MusicInstrumentDefinition";

export const MELODIC_INSTRUMENTS = {
  harp: {
    display_name: "Harp",
    partials: [
      { waveform: "triangle", ratio: 1, gain: 1 },
      { waveform: "sine", ratio: 2, gain: 0.35 },
      { waveform: "sine", ratio: 3, gain: 0.1 },
    ],
    envelope: { attack_seconds: 0.004, decay_seconds: 2.4, sustain_level: 0, release_seconds: 0 },
    gain: 0.2,
    filter: { type: "lowpass", peak_ratio: 9, sustain_ratio: 2.5, decay_seconds: 0.7, q: 0.6, max_hz: 9000 },
  },
  lute: {
    display_name: "Lute",
    partials: [
      { waveform: "sawtooth", ratio: 1, gain: 1 },
      { waveform: "triangle", ratio: 2, gain: 0.3 },
    ],
    envelope: { attack_seconds: 0.003, decay_seconds: 1.3, sustain_level: 0, release_seconds: 0 },
    gain: 0.12,
    filter: { type: "lowpass", peak_ratio: 7, sustain_ratio: 1.6, decay_seconds: 0.18, q: 1.2, max_hz: 7000 },
  },
  flute: {
    display_name: "Flute",
    partials: [
      { waveform: "sine", ratio: 1, gain: 1 },
      { waveform: "triangle", ratio: 1, gain: 0.25, detune_cents: 4 },
      { waveform: "sine", ratio: 2, gain: 0.12 },
    ],
    envelope: { attack_seconds: 0.07, decay_seconds: 0.25, sustain_level: 0.82, release_seconds: 0.22 },
    gain: 0.15,
    vibrato: { cents: 12, hz: 5.2, delay_seconds: 0.22 },
    noise: { color: "white", filter_type: "bandpass", hz: 2600, q: 1.5, gain: 0.35, attack_seconds: 0.015, decay_seconds: 0.09 },
  },
  ocarina: {
    display_name: "Ocarina",
    partials: [
      { waveform: "sine", ratio: 1, gain: 1 },
      { waveform: "sine", ratio: 3, gain: 0.06 },
    ],
    envelope: { attack_seconds: 0.05, decay_seconds: 0.3, sustain_level: 0.85, release_seconds: 0.25 },
    gain: 0.16,
    vibrato: { cents: 8, hz: 4.6, delay_seconds: 0.3 },
    noise: { color: "white", filter_type: "bandpass", hz: 1800, q: 2, gain: 0.2, attack_seconds: 0.01, decay_seconds: 0.06 },
  },
  strings: {
    display_name: "Strings",
    partials: [
      { waveform: "sawtooth", ratio: 1, gain: 1, detune_cents: -6 },
      { waveform: "sawtooth", ratio: 1, gain: 1, detune_cents: 6 },
    ],
    envelope: { attack_seconds: 0.45, decay_seconds: 0.8, sustain_level: 0.85, release_seconds: 0.9 },
    gain: 0.045,
    filter: { type: "lowpass", peak_ratio: 3.2, sustain_ratio: 2.4, decay_seconds: 1.2, q: 0.5, max_hz: 3200 },
    vibrato: { cents: 5, hz: 5, delay_seconds: 0.4 },
  },
  strings_lead: {
    display_name: "Violins",
    partials: [
      { waveform: "sawtooth", ratio: 1, gain: 1, detune_cents: -4 },
      { waveform: "sawtooth", ratio: 1, gain: 0.8, detune_cents: 5 },
    ],
    envelope: { attack_seconds: 0.12, decay_seconds: 0.4, sustain_level: 0.85, release_seconds: 0.35 },
    gain: 0.07,
    filter: { type: "lowpass", peak_ratio: 4.5, sustain_ratio: 3, decay_seconds: 0.6, q: 0.7, max_hz: 5000 },
    vibrato: { cents: 14, hz: 5.6, delay_seconds: 0.2 },
  },
  staccato_strings: {
    display_name: "Bowed strings",
    partials: [
      { waveform: "sawtooth", ratio: 1, gain: 1, detune_cents: -5 },
      { waveform: "sawtooth", ratio: 1, gain: 1, detune_cents: 5 },
    ],
    envelope: { attack_seconds: 0.012, decay_seconds: 0.12, sustain_level: 0.6, release_seconds: 0.07 },
    gain: 0.055,
    filter: { type: "lowpass", peak_ratio: 5, sustain_ratio: 2.5, decay_seconds: 0.12, q: 0.8, max_hz: 5000 },
  },
  pizzicato: {
    display_name: "Pizzicato strings",
    partials: [
      { waveform: "triangle", ratio: 1, gain: 1 },
      { waveform: "sawtooth", ratio: 1, gain: 0.35 },
    ],
    envelope: { attack_seconds: 0.003, decay_seconds: 0.45, sustain_level: 0, release_seconds: 0 },
    gain: 0.15,
    filter: { type: "lowpass", peak_ratio: 6, sustain_ratio: 1.3, decay_seconds: 0.08, q: 1, max_hz: 5000 },
  },
  horn: {
    display_name: "Horn",
    partials: [
      { waveform: "sawtooth", ratio: 1, gain: 1 },
      { waveform: "sine", ratio: 1, gain: 0.7 },
    ],
    envelope: { attack_seconds: 0.07, decay_seconds: 0.35, sustain_level: 0.8, release_seconds: 0.25 },
    gain: 0.11,
    filter: { type: "lowpass", peak_ratio: 4.5, sustain_ratio: 2.2, decay_seconds: 0.4, q: 0.9, max_hz: 3000 },
    vibrato: { cents: 6, hz: 5, delay_seconds: 0.35 },
  },
  brass: {
    display_name: "Brass",
    partials: [
      { waveform: "sawtooth", ratio: 1, gain: 1, detune_cents: -4 },
      { waveform: "sawtooth", ratio: 1, gain: 1, detune_cents: 4 },
    ],
    envelope: { attack_seconds: 0.03, decay_seconds: 0.25, sustain_level: 0.6, release_seconds: 0.15 },
    gain: 0.045,
    filter: { type: "lowpass", peak_ratio: 6, sustain_ratio: 2, decay_seconds: 0.25, q: 1.2, max_hz: 4500 },
  },
  choir: {
    display_name: "Choir",
    partials: [
      { waveform: "triangle", ratio: 1, gain: 1, detune_cents: -5 },
      { waveform: "triangle", ratio: 1, gain: 1, detune_cents: 5 },
      { waveform: "sine", ratio: 2, gain: 0.3 },
    ],
    envelope: { attack_seconds: 0.6, decay_seconds: 1, sustain_level: 0.9, release_seconds: 1.1 },
    gain: 0.06,
    filter: { type: "lowpass", peak_ratio: 3, sustain_ratio: 2.5, decay_seconds: 1, q: 0.7, max_hz: 2400 },
    vibrato: { cents: 7, hz: 4.5, delay_seconds: 0.5 },
  },
  bass_pluck: {
    display_name: "Upright bass",
    partials: [
      { waveform: "triangle", ratio: 1, gain: 1 },
      { waveform: "sawtooth", ratio: 1, gain: 0.25 },
    ],
    envelope: { attack_seconds: 0.006, decay_seconds: 1.1, sustain_level: 0, release_seconds: 0 },
    gain: 0.26,
    filter: { type: "lowpass", peak_ratio: 6, sustain_ratio: 2, decay_seconds: 0.15, q: 0.9, max_hz: 2000 },
  },
  bass_bowed: {
    display_name: "Cellos and basses",
    partials: [
      { waveform: "sawtooth", ratio: 1, gain: 1, detune_cents: -3 },
      { waveform: "triangle", ratio: 1, gain: 0.8, detune_cents: 3 },
    ],
    envelope: { attack_seconds: 0.25, decay_seconds: 0.6, sustain_level: 0.85, release_seconds: 0.6 },
    gain: 0.11,
    filter: { type: "lowpass", peak_ratio: 3, sustain_ratio: 2.2, decay_seconds: 0.8, q: 0.6, max_hz: 1500 },
  },
  bell: {
    display_name: "Bells",
    partials: [
      { waveform: "sine", ratio: 1, gain: 1 },
      { waveform: "sine", ratio: 2.76, gain: 0.35 },
      { waveform: "sine", ratio: 5.4, gain: 0.15 },
    ],
    envelope: { attack_seconds: 0.002, decay_seconds: 2.8, sustain_level: 0, release_seconds: 0 },
    gain: 0.06,
    filter: { type: "lowpass", peak_ratio: 12, sustain_ratio: 2, decay_seconds: 0.6, max_hz: 12000 },
  },
} as const satisfies Record<string, IMusicInstrumentDefinition>;
