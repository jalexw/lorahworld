"use client";

// audio-buffers.ts
//
// The buffers the shared audio graph fills for everything to loop or
// convolve through: the three noise loops (`noise-buffers.ts`) and the
// soundtrack's hall (`music/reverb-impulse.ts`). White noise is made at
// once (the effects need it on the first click); the rest is filled in idle
// slots just after, one per slot, so the gesture that creates the graph is
// not held up generating them.

import { fillReverbImpulse, REVERB_SECONDS } from "./music/reverb-impulse";
import {
  fillNoiseLoop,
  NOISE_LOOP_CROSSFADE_SECONDS,
  NOISE_LOOP_SECONDS,
  type NoiseColor,
} from "./noise-buffers";

export function createNoiseBuffer(context: AudioContext, color: NoiseColor): AudioBuffer {
  const frameCount: number = Math.floor(context.sampleRate * NOISE_LOOP_SECONDS[color]);
  const buffer = context.createBuffer(1, frameCount, context.sampleRate);
  fillNoiseLoop(color, buffer.getChannelData(0), context.sampleRate * NOISE_LOOP_CROSSFADE_SECONDS);
  return buffer;
}

export function createReverbBuffer(context: AudioContext): AudioBuffer {
  const frameCount: number = Math.floor(context.sampleRate * REVERB_SECONDS);
  const buffer = context.createBuffer(2, frameCount, context.sampleRate);
  fillReverbImpulse(buffer.getChannelData(0), buffer.getChannelData(1), context.sampleRate);
  return buffer;
}

/** Run `task` when the browser is idle (soon regardless), or on a short timeout without idle callbacks. */
export function whenIdle(task: () => void): void {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(task, { timeout: 1000 });
  } else {
    window.setTimeout(task, 50);
  }
}

/** Run each task in its own idle slot, in order. */
export function eachWhenIdle(tasks: readonly (() => void)[]): void {
  const [first, ...rest] = tasks;
  if (!first) {
    return;
  }
  whenIdle(() => {
    first();
    eachWhenIdle(rest);
  });
}
