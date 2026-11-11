// MusicInstrumentDefinition.ts
//
// What the soundtrack's instruments are made of, as data (like the sound
// effect recipes): a few oscillator partials over the note's pitch, an
// amplitude envelope — struck (a harp's pluck ringing away) or held (a
// flute's or the strings' attack, sustain and release) —, a filter that
// opens with the note and closes as it rings (the brightness of a pluck), a
// pitch drop for drums, a vibrato, and a burst of filtered noise (a flute's
// breath, a drum's skin, a shaker's beads). `schedule-music-note.ts`
// interprets one into a node graph per note.

export type MusicWaveform = "sine" | "triangle" | "sawtooth" | "square";

export interface IMusicPartial {
  readonly waveform: MusicWaveform;
  /** Its frequency as a multiple of the note's (1 the fundamental, 2 an octave up, 2.76 a bell's). */
  readonly ratio: number;
  /** Its level relative to the others (the first is usually 1). */
  readonly gain: number;
  /** Cents off pitch: two saws a few cents apart make a section's warmth. */
  readonly detune_cents?: number;
}

export interface IMusicEnvelope {
  /** Seconds from silence to the peak. */
  readonly attack_seconds: number;
  /**
   * A struck voice (sustain 0): seconds the ring takes to die away whatever
   * the note's written length. A held voice: seconds it takes to settle
   * from the peak to its sustain.
   */
  readonly decay_seconds: number;
  /** The held level as a share of the peak; 0 for a struck instrument. */
  readonly sustain_level: number;
  /** A held voice's fade after its note ends, in seconds. */
  readonly release_seconds: number;
}

export interface IMusicVoiceFilter {
  readonly type: "lowpass" | "bandpass" | "highpass";
  /** The cutoff at the note's start, as a multiple of its pitch (louder notes open further). */
  readonly peak_ratio: number;
  /** Where it settles, as a multiple of the pitch. */
  readonly sustain_ratio: number;
  /** Seconds it takes to close from the peak to the sustain. */
  readonly decay_seconds: number;
  readonly q?: number;
  /** The cutoff never goes above this (Hz). */
  readonly max_hz?: number;
}

export interface IMusicNoiseBurst {
  readonly color: "white" | "pink";
  readonly filter_type: "lowpass" | "bandpass" | "highpass";
  /** The filter's frequency: fixed Hz, or a multiple of the note's pitch. */
  readonly hz?: number;
  readonly ratio?: number;
  readonly q?: number;
  /** Its level relative to the partials' peak. */
  readonly gain: number;
  readonly attack_seconds: number;
  /** Seconds it takes to die away after the attack. */
  readonly decay_seconds: number;
}

export interface IMusicInstrumentDefinition {
  readonly display_name: string;
  /** None for a purely noisy instrument (a shaker, a cymbal). */
  readonly partials: readonly IMusicPartial[];
  readonly envelope: IMusicEnvelope;
  /** The voice's peak gain at full velocity. */
  readonly gain: number;
  readonly filter?: IMusicVoiceFilter;
  /** A drum's skin: the pitch starts `ratio` times higher and falls to the note over `seconds`. */
  readonly pitch_drop?: { readonly ratio: number; readonly seconds: number };
  /** A player's vibrato, in cents, at `hz`, swelling in after `delay_seconds` (a held voice only). */
  readonly vibrato?: { readonly cents: number; readonly hz: number; readonly delay_seconds: number };
  readonly noise?: IMusicNoiseBurst;
}

/** Whether the instrument is struck (rings away) rather than held. */
export function isStruckInstrument(definition: IMusicInstrumentDefinition): boolean {
  return definition.envelope.sustain_level <= 0;
}
