"use client";

import type { SoundEffectId } from "./sound-effects";
import { getSoundEffectDefinition } from "./sound-effects";
import { scheduleSoundEffect } from "./scheduleSoundEffect";

/**
 * The shared audio output for the whole game. One lazily created
 * `AudioContext` (browsers cap how many a page may hold, the same reason the
 * character headshots share one WebGL context) plays every sound effect
 * through a single master gain, and every "noise" recipe layer loops one
 * shared white-noise buffer.
 */

/** Applied over each recipe's own layer gains. */
const MASTER_VOLUME = 0.5;

/** Seconds of looping white noise shared by every "noise" layer. */
const NOISE_BUFFER_SECONDS = 1;

interface GameAudioGraph {
  context: AudioContext;
  masterGain: GainNode;
  noiseBuffer: AudioBuffer;
}

let graph: GameAudioGraph | null = null;

function createWhiteNoiseBuffer(context: AudioContext): AudioBuffer {
  const frameCount: number = Math.floor(
    context.sampleRate * NOISE_BUFFER_SECONDS,
  );
  const buffer = context.createBuffer(1, frameCount, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * Returns the shared audio graph, creating it on first use. Returns null
 * where audio output does not exist (during SSR, or a browser without the
 * Web Audio API) — callers treat that as "this sound just doesn't play".
 */
function getOrCreateGameAudioGraph(): GameAudioGraph | null {
  if (graph) {
    return graph;
  }
  if (typeof window === "undefined" || typeof window.AudioContext !== "function") {
    return null;
  }
  const context = new window.AudioContext();
  const masterGain = context.createGain();
  masterGain.gain.value = MASTER_VOLUME;
  masterGain.connect(context.destination);
  graph = { context, masterGain, noiseBuffer: createWhiteNoiseBuffer(context) };
  return graph;
}

/** Whether the shared context exists and is actually producing output. */
export function isGameAudioRunning(): boolean {
  return graph?.context.state === "running";
}

/**
 * Creates the shared context if needed and asks a suspended one to resume.
 * Browsers only honor the resume when it happens during a user gesture, so
 * this is what `useGameAudioUnlock` calls from its gesture listeners.
 */
export function resumeGameAudio(): void {
  const audio = getOrCreateGameAudioGraph();
  if (audio && audio.context.state === "suspended") {
    void audio.context.resume();
  }
}

/**
 * Plays a sound effect from the registry. Safe to call anywhere: with no
 * audio output available the call is a no-op, and on a still-suspended
 * context the effect is scheduled against the frozen clock and sounds when
 * the context resumes (combat sounds follow user clicks, so in practice the
 * context is already running by the first play).
 */
export function playSoundEffect(sound_effect_id: SoundEffectId): void {
  const audio = getOrCreateGameAudioGraph();
  if (!audio) {
    return;
  }
  if (audio.context.state === "suspended") {
    void audio.context.resume();
  }
  scheduleSoundEffect({
    context: audio.context,
    destination: audio.masterGain,
    noise_buffer: audio.noiseBuffer,
    definition: getSoundEffectDefinition(sound_effect_id),
  });
}
