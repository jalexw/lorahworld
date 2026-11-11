"use client";

// game-audio-graph.ts
//
// The shared audio output for the whole game. One lazily created
// `AudioContext` (browsers cap how many a page may hold, the same reason the
// character headshots share one WebGL context) with three buses — the
// effects (combat, items, footsteps) and the ambience (the soundscape,
// through the arrival's swell: `ambience-arrival.ts`) feeding a low-pass the
// ambience closes under water, and the music (the soundtrack, `music/`,
// through its own arrival swell but never muffled: it is not a sound of the
// world) — then a master gain. The buses and the master follow the player's
// sound settings live (`useAudioSettingsStore`). Every noise layer loops one
// of three shared noise buffers (white, pink, brown; `noise-buffers.ts`), and
// the music rings through a made hall (`music/reverb-impulse.ts`).

import { resolveAudioBusGains } from "@/lib/AudioSettings";
import useAudioSettingsStore from "@/stores/useAudioSettingsStore";
import { applyAudioBusGains } from "./audio-bus-volumes";
import { MUFFLE_OPEN_HZ } from "./live-audio-api";
import {
  AMBIENCE_ARRIVAL_RELEASE_SECONDS,
  holdAmbience,
  swellAmbience,
} from "./ambience-arrival";
import type { NoiseColor } from "./noise-buffers";
import { createNoiseBuffer, createReverbBuffer, eachWhenIdle } from "./audio-buffers";

export interface GameAudioGraph {
  context: AudioContext;
  master: GainNode;
  muffle: BiquadFilterNode;
  effects: GainNode;
  ambience: GainNode;
  /** After the ambience bus: held silent while arriving in a world, then swelled up. */
  arrival: GainNode;
  /** The soundtrack's bus (its volume setting), straight to the master through `music_arrival`. */
  music: GainNode;
  /** After the music bus: held and swelled with the ambience's arrival. */
  music_arrival: GainNode;
  /** The music's hall (stereo impulse response), filled in idle time after the noise loops. */
  reverb?: AudioBuffer;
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

/** Fill the soundscape's pink and brown loops and the music's hall, one per idle slot (each takes a few milliseconds). */
function fillBuffersWhenIdle(audio: GameAudioGraph): void {
  eachWhenIdle([
    (): void => {
      audio.noise.pink = createNoiseBuffer(audio.context, "pink");
    },
    (): void => {
      audio.noise.brown = createNoiseBuffer(audio.context, "brown");
    },
    (): void => {
      audio.reverb = createReverbBuffer(audio.context);
    },
  ]);
}

function applySettings(audio: GameAudioGraph, immediate: boolean): void {
  applyAudioBusGains(
    { master: audio.master.gain, ambience: audio.ambience.gain, effects: audio.effects.gain, music: audio.music.gain },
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
  const music_arrival = context.createGain();
  music_arrival.gain.value = ambienceHeldForArrival ? 0 : 1;
  music_arrival.connect(master);
  const music = context.createGain();
  music.connect(music_arrival);
  const created: GameAudioGraph = {
    context,
    master,
    muffle,
    effects,
    ambience,
    arrival,
    music,
    music_arrival,
    noise: { white: createNoiseBuffer(context, "white") },
  };
  graph = created;
  fillBuffersWhenIdle(created);
  applySettings(created, true);
  // Every settings change glides the buses to it, menu open or not
  useAudioSettingsStore.subscribe(() => applySettings(created, false));
  return created;
}

/** The shared graph if it exists and is producing output, else null (never creates it). */
export function getRunningGameAudioGraph(): GameAudioGraph | null {
  return graph?.context.state === "running" ? graph : null;
}

/** A world view mounted under the loading screen: keep the soundscape and the music silent until it is seen. */
export function holdAmbienceForArrival(): void {
  ambienceHeldForArrival = true;
  if (graph) {
    holdAmbience(graph.arrival.gain, graph.context.currentTime);
    holdAmbience(graph.music_arrival.gain, graph.context.currentTime);
  }
}

/** The view is opening on the world: bring the soundscape and the music up with it. */
export function swellAmbienceOnArrival(): void {
  ambienceHeldForArrival = false;
  if (graph) {
    swellAmbience(graph.arrival.gain, graph.context.currentTime);
    swellAmbience(graph.music_arrival.gain, graph.context.currentTime);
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
    swellAmbience(graph.music_arrival.gain, graph.context.currentTime, AMBIENCE_ARRIVAL_RELEASE_SECONDS);
  }
}
