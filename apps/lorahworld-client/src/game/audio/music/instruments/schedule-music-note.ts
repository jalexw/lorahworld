// schedule-music-note.ts
//
// One note of the soundtrack, from its instrument's recipe
// (`MusicInstrumentDefinition.ts`) to a node graph: the partials (each
// oscillator at the note's pitch times its ratio, detuned by its cents,
// falling in from a drum's pitch drop, wavering with the vibrato) through
// the instrument's opening-and-closing filter into the amplitude envelope,
// and the noise burst beside them. Pitch and filter automation run at
// k-rate (once per render block): with dozens of voices sounding, per-sample
// biquad coefficients would cost more than everything else together. Every source stops when the note has
// died away, so a finished note leaves nothing running. Pure over the
// structural Web Audio slice (`../music-audio-api.ts`).

import type { ILiveAudioNode, INoiseBuffers } from "../../live-audio-api";
import type { IMusicAudioContext } from "../music-audio-api";
import { midiToHz } from "../music-theory";
import { isStruckInstrument, type IMusicInstrumentDefinition, type IMusicNoiseBurst } from "./MusicInstrumentDefinition";
import { vibratoCurve, vibratoSpan } from "./vibrato-curve";

/** Exponential ramps end here instead of at zero (which they cannot reach): far below hearing. */
const SILENT_GAIN = 0.0001;

/** No filter is asked to go above this. */
const MAX_FILTER_HZ = 18000;

/** How far into a noise loop a burst may start (within the shortest, the white second). */
const NOISE_OFFSET_SECONDS = 0.9;

export interface IScheduleMusicNoteOpts {
  context: IMusicAudioContext;
  destination: ILiveAudioNode;
  noise: INoiseBuffers;
  definition: IMusicInstrumentDefinition;
  midi: number;
  /** In [0, 1]. */
  velocity: number;
  /** When it starts on the context's clock. */
  start: number;
  /** Its written length in seconds (a struck instrument rings on past it). */
  seconds: number;
  random?: () => number;
}

/** When a note of `definition` started at `start` and written `seconds` long has died away. */
export function musicNoteEnd(definition: IMusicInstrumentDefinition, start: number, seconds: number): number {
  const { attack_seconds, decay_seconds, release_seconds } = definition.envelope;
  if (isStruckInstrument(definition)) {
    return start + attack_seconds + decay_seconds;
  }
  return start + Math.max(seconds, attack_seconds) + release_seconds;
}

function scheduleNoiseBurst(opts: IScheduleMusicNoteOpts, burst: IMusicNoiseBurst, peak: number, hz: number): void {
  const { context, destination, noise, start } = opts;
  const end: number = start + burst.attack_seconds + burst.decay_seconds;
  const source = context.createBufferSource();
  source.buffer = noise[burst.color];
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.frequency.automationRate = "k-rate";
  filter.Q.automationRate = "k-rate";
  filter.type = burst.filter_type;
  filter.frequency.setValueAtTime(Math.min(MAX_FILTER_HZ, burst.hz ?? hz * (burst.ratio ?? 1)), start);
  filter.Q.setValueAtTime(burst.q ?? 1, start);
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(SILENT_GAIN, start);
  envelope.gain.linearRampToValueAtTime(Math.max(SILENT_GAIN, peak * burst.gain), start + burst.attack_seconds);
  envelope.gain.exponentialRampToValueAtTime(SILENT_GAIN, end);
  source.connect(filter);
  filter.connect(envelope);
  envelope.connect(destination);
  source.start(start, (opts.random ?? Math.random)() * NOISE_OFFSET_SECONDS);
  source.stop(end);
}

/** Schedule the note; returns when it has died away (its sources stop then). */
export function scheduleMusicNote(opts: IScheduleMusicNoteOpts): number {
  const { context, destination, definition, start, seconds } = opts;
  const velocity: number = Math.min(1, Math.max(0, opts.velocity));
  const peak: number = definition.gain * velocity;
  const end: number = musicNoteEnd(definition, start, seconds);
  if (peak <= 0) {
    return end;
  }
  const hz: number = midiToHz(opts.midi);
  const { attack_seconds, decay_seconds, sustain_level, release_seconds } = definition.envelope;
  const struck: boolean = isStruckInstrument(definition);

  if (definition.partials.length > 0) {
    const amp = context.createGain();
    amp.gain.setValueAtTime(SILENT_GAIN, start);
    amp.gain.linearRampToValueAtTime(peak, start + attack_seconds);
    if (struck) {
      amp.gain.exponentialRampToValueAtTime(SILENT_GAIN, end);
    } else {
      amp.gain.setTargetAtTime(peak * sustain_level, start + attack_seconds, decay_seconds / 3);
      amp.gain.setTargetAtTime(0, start + Math.max(seconds, attack_seconds), release_seconds / 5);
    }
    amp.connect(destination);
    let input: ILiveAudioNode = amp;
    if (definition.filter) {
      const { type, peak_ratio, sustain_ratio, decay_seconds: filter_decay, q, max_hz } = definition.filter;
      const ceiling: number = Math.min(MAX_FILTER_HZ, max_hz ?? MAX_FILTER_HZ);
      const opened: number = sustain_ratio + (peak_ratio - sustain_ratio) * (0.5 + 0.5 * velocity);
      const filter = context.createBiquadFilter();
      filter.frequency.automationRate = "k-rate";
      filter.Q.automationRate = "k-rate";
      filter.type = type;
      filter.Q.setValueAtTime(q ?? 0.7, start);
      filter.frequency.setValueAtTime(Math.min(ceiling, hz * opened), start);
      filter.frequency.setTargetAtTime(Math.min(ceiling, hz * sustain_ratio), start + attack_seconds, filter_decay / 3);
      filter.connect(amp);
      input = filter;
    }
    const vibrato =
      definition.vibrato && !struck
        ? vibratoSpan(vibratoCurve(definition.vibrato.cents, definition.vibrato.hz), end - start - definition.vibrato.delay_seconds)
        : null;
    for (const partial of definition.partials) {
      const oscillator = context.createOscillator();
      oscillator.type = partial.waveform;
      oscillator.frequency.automationRate = "k-rate";
      oscillator.detune.automationRate = "k-rate";
      const partial_hz: number = hz * partial.ratio * 2 ** ((partial.detune_cents ?? 0) / 1200);
      if (definition.pitch_drop) {
        oscillator.frequency.setValueAtTime(partial_hz * definition.pitch_drop.ratio, start);
        oscillator.frequency.exponentialRampToValueAtTime(partial_hz, start + definition.pitch_drop.seconds);
      } else {
        oscillator.frequency.setValueAtTime(partial_hz, start);
      }
      if (vibrato && definition.vibrato) {
        oscillator.detune.setValueCurveAtTime(vibrato.values, start + definition.vibrato.delay_seconds, vibrato.seconds);
      }
      if (partial.gain === 1) {
        oscillator.connect(input);
      } else {
        const level = context.createGain();
        level.gain.setValueAtTime(partial.gain, start);
        oscillator.connect(level);
        level.connect(input);
      }
      oscillator.start(start);
      oscillator.stop(end);
    }
  }
  if (definition.noise) {
    scheduleNoiseBurst(opts, definition.noise, peak, hz);
  }
  return end;
}
