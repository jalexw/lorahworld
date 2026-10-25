import type { SoundEffectDefinition } from "./SoundEffectDefinition";
import { soundEffectDurationSeconds } from "./SoundEffectDefinition";

/**
 * The slice of the Web Audio API that interpreting a sound effect recipe
 * needs. A real `AudioContext` satisfies these structurally; tests drive the
 * interpreter with a hand-rolled fake instead (bun tests have no DOM, and a
 * fake also lets them assert on the scheduled node graph).
 */
export interface ISoundEffectAudioParam {
  setValueAtTime(value: number, startTime: number): unknown;
  linearRampToValueAtTime(value: number, endTime: number): unknown;
  exponentialRampToValueAtTime(value: number, endTime: number): unknown;
}

export interface ISoundEffectAudioNode {
  connect(destination: ISoundEffectAudioNode): unknown;
}

export interface ISoundEffectSourceNode extends ISoundEffectAudioNode {
  start(when?: number): unknown;
  stop(when?: number): unknown;
}

export interface ISoundEffectOscillatorNode extends ISoundEffectSourceNode {
  type: string;
  frequency: ISoundEffectAudioParam;
}

export interface ISoundEffectGainNode extends ISoundEffectAudioNode {
  gain: ISoundEffectAudioParam;
}

export interface ISoundEffectBufferSourceNode extends ISoundEffectSourceNode {
  buffer: unknown;
  loop: boolean;
}

export interface ISoundEffectBiquadFilterNode extends ISoundEffectAudioNode {
  type: string;
  frequency: ISoundEffectAudioParam;
  Q: ISoundEffectAudioParam;
}

export interface ISoundEffectAudioContext {
  readonly currentTime: number;
  createOscillator(): ISoundEffectOscillatorNode;
  createGain(): ISoundEffectGainNode;
  createBufferSource(): ISoundEffectBufferSourceNode;
  createBiquadFilter(): ISoundEffectBiquadFilterNode;
}

export interface ScheduleSoundEffectOpts {
  context: ISoundEffectAudioContext;
  /** Where every layer's envelope gain feeds into (the player's master gain). */
  destination: ISoundEffectAudioNode;
  /** A buffer of white noise for "noise" layers to loop through their filter. */
  noise_buffer: unknown;
  definition: SoundEffectDefinition;
  /**
   * When the effect starts on the context's clock (default: now) — thunder
   * is scheduled ahead to arrive just as far behind its flash as the strike
   * is away.
   */
  start_at?: number;
}

/**
 * Gain envelopes fade to (and rise from) this instead of true zero:
 * exponential ramps cannot reach zero, and it is far below audibility.
 */
const ENVELOPE_SILENT_GAIN = 0.0001;

/**
 * Builds and schedules the node graph for one play of a sound effect,
 * starting at the context's current time (or `start_at`, if later). Every
 * layer plays through its own envelope gain (silent → linear attack to
 * `peak_gain` → exponential decay back to silence), and every source node
 * is stopped at the end of its layer, so a finished effect leaves nothing
 * running.
 *
 * Returns the effect's total duration in seconds.
 */
export function scheduleSoundEffect({
  context,
  destination,
  noise_buffer,
  definition,
  start_at,
}: ScheduleSoundEffectOpts): number {
  const now: number = Math.max(context.currentTime, start_at ?? 0);

  for (const layer of definition.layers) {
    const startAt: number = now + (layer.delay_seconds ?? 0);
    const endAt: number = startAt + layer.duration_seconds;

    const envelope = context.createGain();
    envelope.gain.setValueAtTime(ENVELOPE_SILENT_GAIN, startAt);
    envelope.gain.linearRampToValueAtTime(
      layer.peak_gain,
      startAt + layer.attack_seconds,
    );
    envelope.gain.exponentialRampToValueAtTime(ENVELOPE_SILENT_GAIN, endAt);
    envelope.connect(destination);

    switch (layer.kind) {
      case "tone": {
        const oscillator = context.createOscillator();
        oscillator.type = layer.waveform;
        oscillator.frequency.setValueAtTime(layer.frequency.start_hz, startAt);
        oscillator.frequency.exponentialRampToValueAtTime(
          layer.frequency.end_hz,
          endAt,
        );
        oscillator.connect(envelope);
        oscillator.start(startAt);
        oscillator.stop(endAt);
        break;
      }

      case "noise": {
        const source = context.createBufferSource();
        source.buffer = noise_buffer;
        source.loop = true;
        const filter = context.createBiquadFilter();
        filter.type = layer.filter_type;
        filter.frequency.setValueAtTime(
          layer.filter_frequency.start_hz,
          startAt,
        );
        filter.frequency.exponentialRampToValueAtTime(
          layer.filter_frequency.end_hz,
          endAt,
        );
        if (layer.filter_q !== undefined) {
          filter.Q.setValueAtTime(layer.filter_q, startAt);
        }
        source.connect(filter);
        filter.connect(envelope);
        source.start(startAt);
        source.stop(endAt);
        break;
      }

      default: {
        const _exhaustive: never = layer;
        void _exhaustive;
      }
    }
  }

  return soundEffectDurationSeconds(definition);
}
