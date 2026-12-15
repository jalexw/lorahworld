"use client";

// GameAudioPlayer.ts
//
// The game's sound output, as the rest of the client sees it: resuming the
// shared context on a gesture, playing a registered sound effect (or any
// recipe) through the effects bus, and handing the soundscape and the
// soundtrack the live graph once it is running. The graph itself — the
// context, the effects, ambience and music buses, the under-water low-pass,
// the master gain and the volume settings applied to them — is
// `game-audio-graph.ts`.

import type { SoundEffectId } from "./sound-effects";
import { getSoundEffectDefinition } from "./sound-effects";
import { scheduleSoundEffect } from "./scheduleSoundEffect";
import type { SoundEffectDefinition } from "./SoundEffectDefinition";
import type { ILiveAudioOutput } from "./live-audio-api";
import type { IMusicAudioOutput } from "./music/music-audio-api";
import {
  getOrCreateGameAudioGraph,
  getRunningGameAudioGraph,
} from "./game-audio-graph";

/** Whether the shared context exists and is actually producing output. */
export function isGameAudioRunning(): boolean {
  return getRunningGameAudioGraph() !== null;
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
 * Makes the shared graph ahead of its first sound: called as a game view
 * mounts under the loading screen (`WorldArrivalDirector`), so the context,
 * its white noise and — in the idle slots after — the pink and brown loops
 * and the music's hall, then the soundscape's bed and the soundtrack built
 * on them, are all made while the loading screen covers the view. Left to
 * the arrival's chime, they were made in the first frames of the swoop
 * into the world: tens of milliseconds at once, then more as each buffer
 * filled. It never wakes a suspended context (the chime and the gesture
 * unlock do), and the soundscape and the music stay held silent until the
 * arrival swells them.
 */
export function prepareGameAudio(): void {
  getOrCreateGameAudioGraph();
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
    destination: audio.effects,
    noise_buffer: audio.noise.white,
    definition: getSoundEffectDefinition(sound_effect_id),
  });
}

/** How long a "now or never" sound may wait for the context to wake before it is dropped. */
export const PLAY_NOW_GRACE_MS = 250 as const satisfies number;

/**
 * Plays a sound effect now or not at all: for a sound tied to a moment no
 * click caused (the arrival in a world). It wakes the context if the
 * browser allows it — it usually does, the player having clicked their way
 * into the game — but never leaves the sound queued on a context that stays
 * suspended, to go off late at the player's first click.
 */
export function playSoundEffectNow(sound_effect_id: SoundEffectId): void {
  const audio = getOrCreateGameAudioGraph();
  if (!audio) {
    return;
  }
  const play = (): void => {
    scheduleSoundEffect({
      context: audio.context,
      destination: audio.effects,
      noise_buffer: audio.noise.white,
      definition: getSoundEffectDefinition(sound_effect_id),
    });
  };
  if (audio.context.state === "running") {
    play();
    return;
  }
  const asked_at: number = performance.now();
  audio.context.resume().then(
    (): void => {
      if (audio.context.state === "running" && performance.now() - asked_at <= PLAY_NOW_GRACE_MS) {
        play();
      }
    },
    (): void => {},
  );
}

/**
 * Plays a recipe built on the spot (a footstep varied step by step) through
 * the effects bus — only once the audio is running: it never creates or
 * wakes the context itself, so sounds of the world going by stay silent
 * until the player's first gesture unlocks it.
 */
export function playSoundRecipe(definition: SoundEffectDefinition): void {
  const audio = getRunningGameAudioGraph();
  if (!audio) {
    return;
  }
  scheduleSoundEffect({
    context: audio.context,
    destination: audio.effects,
    noise_buffer: audio.noise.white,
    definition,
  });
}

/** The live output handed out, made once per graph (asked for every frame). */
let liveOutput: ILiveAudioOutput | null = null;

/**
 * The live graph for the soundscape (`ambience/`), or null until the shared
 * context exists, is running and has its noise loops — the bed is built
 * lazily after the gesture unlock, never before.
 */
export function getRunningGameAudio(): ILiveAudioOutput | null {
  const audio = getRunningGameAudioGraph();
  if (!audio) {
    return null;
  }
  const { white, pink, brown } = audio.noise;
  if (!pink || !brown) {
    return null;
  }
  if (liveOutput?.context !== audio.context) {
    liveOutput = {
      context: audio.context,
      ambience: audio.ambience,
      effects: audio.effects,
      muffle: audio.muffle,
      noise: { white, pink, brown },
    };
  }
  return liveOutput;
}

/** The music's output handed out, made once per graph (asked for every frame). */
let musicOutput: IMusicAudioOutput | null = null;

/**
 * The live graph for the soundtrack (`music/`), or null until the shared
 * context exists, is running and has its noise loops and its hall — like
 * the soundscape, the music only starts after the gesture unlock.
 */
export function getRunningGameMusic(): IMusicAudioOutput | null {
  const audio = getRunningGameAudioGraph();
  if (!audio) {
    return null;
  }
  const { white, pink, brown } = audio.noise;
  if (!pink || !brown || !audio.reverb) {
    return null;
  }
  if (musicOutput?.context !== audio.context) {
    musicOutput = {
      context: audio.context,
      music: audio.music,
      noise: { white, pink, brown },
      reverb: audio.reverb,
    };
  }
  return musicOutput;
}
