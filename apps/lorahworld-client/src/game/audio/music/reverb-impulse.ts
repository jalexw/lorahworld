// reverb-impulse.ts
//
// The soundtrack's hall, made rather than recorded: a stereo impulse
// response for the music's convolver — a short pre-delay, then decorrelated
// noise in each ear dying away exponentially, its highs damped faster than
// its lows (a one-pole low-pass closing as the tail goes on), so the harp
// and the flute bloom into a warm room instead of a metallic ring. Pure:
// filled into channel arrays the audio graph makes (`game-audio-graph.ts`).

/** How long the hall rings, in seconds (to about -60 dB). */
export const REVERB_SECONDS = 2.6 as const satisfies number;

/** Silence before the first reflection, in seconds. */
export const REVERB_PRE_DELAY_SECONDS = 0.012 as const satisfies number;

/** The one-pole damping coefficient at the head and at the end of the tail. */
const DAMPING_START = 0.12;
const DAMPING_END = 0.82;

/** -60 dB is a factor of 1000: the decay constant that reaches it over the hall's length. */
const DECAY_TO_SILENCE = Math.log(1000);

/**
 * Fill one channel of the impulse: noise from `random` (centred on 0),
 * damped and decaying, starting after the pre-delay. Normalized so its
 * energy is 1 — the convolver's own normalization then keeps the wet level
 * steady whatever the length.
 */
export function fillReverbChannel(out: Float32Array, sample_rate: number, random: () => number): void {
  const total: number = out.length;
  const pre_delay: number = Math.min(total, Math.round(REVERB_PRE_DELAY_SECONDS * sample_rate));
  let low: number = 0;
  let energy: number = 0;
  for (let i = 0; i < total; i++) {
    if (i < pre_delay) {
      out[i] = 0;
      continue;
    }
    const t: number = (i - pre_delay) / Math.max(1, total - pre_delay);
    const damping: number = DAMPING_START + (DAMPING_END - DAMPING_START) * t;
    low += (1 - damping) * ((random() * 2 - 1) - low);
    const sample: number = low * Math.exp(-DECAY_TO_SILENCE * t);
    out[i] = sample;
    energy += sample * sample;
  }
  if (energy > 0) {
    const scale: number = 1 / Math.sqrt(energy);
    for (let i = pre_delay; i < total; i++) {
      out[i] = out[i]! * scale;
    }
  }
}

/** Both ears of the hall, from independent noise so the tail spreads wide. */
export function fillReverbImpulse(
  left: Float32Array,
  right: Float32Array,
  sample_rate: number,
  random: () => number = Math.random,
): void {
  fillReverbChannel(left, sample_rate, random);
  fillReverbChannel(right, sample_rate, random);
}
