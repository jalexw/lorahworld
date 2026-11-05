"use client";

// game-audio-graph.ts
//
// The shared audio output for the whole game. One lazily created
// `AudioContext` (browsers cap how many a page may hold, the same reason the
// character headshots share one WebGL context) with two buses — the effects
// (combat, items, footsteps) and the ambience (the soundscape, through the
// arrival's swell: `ambience-arrival.ts`) — feeding a low-pass the ambience
// closes under water, then a master gain. The buses
// and the master follow the player's sound settings live
// (`useAudioSettingsStore`). Every noise layer loops one of three shared
// noise buffers (white, pink, brown; `noise-buffers.ts`).

import { resolveAudioBusGains } from "@/lib/AudioSettings";
import useAudioSettingsStore from "@/stores/useAudioSettingsStore";
import { applyAudioBusGains } from "./audio-bus-volumes";
import { MUFFLE_OPEN_HZ } from "./live-audio-api";
import {
  AMBIENCE_ARRIVAL_RELEASE_SECONDS,
  holdAmbience,
  swellAmbience,
} from "./ambience-arrival";
import {
  fillNoiseLoop,
  NOISE_LOOP_CROSSFADE_SECONDS,
  NOISE_LOOP_SECONDS,
  type NoiseColor,
} from "./noise-buffers";

export interface GameAudioGraph {
  context: AudioContext;
  master: GainNode;
  muffle: BiquadFilterNode;
  effects: GainNode;
  ambience: GainNode;
  /** After the ambience bus: held silent while arriving in a world, then swelled up. */
  arrival: GainNode;
  /**
   * White noise exists from the start (the effects loop it); the pink and
   * brown loops the soundscape needs are filled in idle time just after, so
   * the gesture that creates the graph is not held up generating them.
   */
  noise: { white: AudioBuffer } & Partial<Record<Exclude<NoiseColor, "white">, AudioBuffer>>;
}

let graph: GameAudioGraph | null = null;

/** Whether an arrival is holding the ambience silent (applied to a graph made meanwhile). */
let ambienceHeldForArrival: boolean = false;

function createNoiseBuffer(context: AudioContext, color: NoiseColor): AudioBuffer {
  const frameCount: number = Math.floor(context.sampleRate * NOISE_LOOP_SECONDS[color]);
  const buffer = context.createBuffer(1, frameCount, context.sampleRate);
  fillNoiseLoop(color, buffer.getChannelData(0), context.sampleRate * NOISE_LOOP_CROSSFADE_SECONDS);
  return buffer;
}

/** Run `task` when the browser is idle (soon regardless), or on a short timeout without idle callbacks. */
function whenIdle(task: () => void): void {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(task, { timeout: 1000 });
  } else {
    window.setTimeout(task, 50);
  }
}

/** Fill the soundscape's pink and brown loops, one per idle slot (each takes a few milliseconds). */
function fillColoredNoiseWhenIdle(audio: GameAudioGraph): void {
  whenIdle(() => {
    audio.noise.pink = createNoiseBuffer(audio.context, "pink");
    whenIdle(() => {
      audio.noise.brown = createNoiseBuffer(audio.context, "brown");
    });
  });
}

function applySettings(audio: GameAudioGraph, immediate: boolean): void {
  applyAudioBusGains(
    { master: audio.master.gain, ambience: audio.ambience.gain, effects: audio.effects.gain },
    resolveAudioBusGains(useAudioSettingsStore.getState()),
    audio.context.currentTime,
    immediate,
  );
}

/**
 * Returns the shared audio graph, creating it on first use. Returns null
 * where audio output does not exist (during SSR, or a browser without the
 * Web Audio API) — callers treat that as "this sound just doesn't play".
 */
export function getOrCreateGameAudioGraph(): GameAudioGraph | null {
  if (graph) {
    return graph;
  }
  if (typeof window === "undefined" || typeof window.AudioContext !== "function") {
    return null;
  }
  const context = new window.AudioContext();
  const master = context.createGain();
  master.connect(context.destination);
  const muffle = context.createBiquadFilter();
  muffle.type = "lowpass";
  muffle.frequency.value = MUFFLE_OPEN_HZ;
  muffle.Q.value = Math.SQRT1_2;
  muffle.connect(master);
  const effects = context.createGain();
  effects.connect(muffle);
  const arrival = context.createGain();
  arrival.gain.value = ambienceHeldForArrival ? 0 : 1;
  arrival.connect(muffle);
  const ambience = context.createGain();
  ambience.connect(arrival);
  const created: GameAudioGraph = {
    context,
    master,
    muffle,
    effects,
    ambience,
    arrival,
    noise: { white: createNoiseBuffer(context, "white") },
  };
  graph = created;
  fillColoredNoiseWhenIdle(created);
  applySettings(created, true);
  // Every settings change glides the buses to it, menu open or not
  useAudioSettingsStore.subscribe(() => applySettings(created, false));
  return created;
}

/** The shared graph if it exists and is producing output, else null (never creates it). */
export function getRunningGameAudioGraph(): GameAudioGraph | null {
  return graph?.context.state === "running" ? graph : null;
}

/** A world view mounted under the loading screen: keep the soundscape silent until it is seen. */
export function holdAmbienceForArrival(): void {
  ambienceHeldForArrival = true;
  if (graph) {
    holdAmbience(graph.arrival.gain, graph.context.currentTime);
  }
}

/** The view is opening on the world: bring the soundscape up with it. */
export function swellAmbienceOnArrival(): void {
  ambienceHeldForArrival = false;
  if (graph) {
    swellAmbience(graph.arrival.gain, graph.context.currentTime);
  }
}

/** The arrival was cut off (the view went away): let the soundscape be heard again. */
export function releaseAmbienceFromArrival(): void {
  if (!ambienceHeldForArrival) {
    return;
  }
  ambienceHeldForArrival = false;
  if (graph) {
    swellAmbience(graph.arrival.gain, graph.context.currentTime, AMBIENCE_ARRIVAL_RELEASE_SECONDS);
  }
}
