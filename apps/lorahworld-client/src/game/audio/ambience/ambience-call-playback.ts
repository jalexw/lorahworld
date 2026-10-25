// ambience-call-playback.ts
//
// Playing the soundscape's one-shots into the bed's sends: an occasional
// call (built from its registry entry, placed across the stereo field, at
// the campfire's side or into the cave echo) and a strike's thunder (the
// crack over white noise and the rolling boom over brown, scheduled on the
// audio clock for the moment the thunder reaches the listener, from the
// side the bolt fell on). Pure over the structural Web Audio slice.

import type { ILightningStrike } from "@/game/world/atmosphere/lightning";
import type { ILiveAudioNode, ILiveAudioOutput } from "../live-audio-api";
import { scheduleSoundEffect } from "../scheduleSoundEffect";
import type { IAmbienceBed } from "./ambience-bed";
import { AMBIENCE_PAN_POSITIONS, nearestPanSlot } from "./ambience-sends";
import type { AmbientCallKind } from "./ambient-call-timers";
import { AMBIENT_CALLS } from "./calls/ambient-calls";
import {
  THUNDER_MAX_LATENESS_SECONDS,
  thunderArrivesIn,
  thunderNearness,
  thunderPan,
} from "./thunder/thunder-schedule";
import { thunderCrackRecipe, thunderLoudness, thunderRumbleRecipe } from "./thunder/thunder-recipes";

/** How far to the side a campfire's crackles and a strike's thunder are placed (of full pan). */
const CAMPFIRE_PAN_WIDTH = 0.8;
const THUNDER_PAN_WIDTH = 0.5;

/** Where the listener stands and which way its right hand points on the ground plane. */
export interface IAmbienceListener {
  x: number;
  y: number;
  z: number;
  right_x: number;
  right_z: number;
}

/** A point's stereo position for the listener, in [-1, 1] (0 when it is right there). */
export function listenerPan(listener: IAmbienceListener, x: number, z: number): number {
  const dx: number = x - listener.x;
  const dz: number = z - listener.z;
  const length: number = Math.hypot(dx, dz);
  if (!(length > 1e-6)) {
    return 0;
  }
  return Math.min(1, Math.max(-1, (dx * listener.right_x + dz * listener.right_z) / length));
}

/** Play one call of a kind at a loudness; `campfire` is where the nearest fire stands. */
export function playAmbientCall(
  output: ILiveAudioOutput,
  bed: IAmbienceBed,
  kind: AmbientCallKind,
  loudness: number,
  listener: IAmbienceListener,
  campfire: { x: number; z: number },
  random: () => number,
): void {
  const call = AMBIENT_CALLS[kind];
  let destination: ILiveAudioNode;
  if (call.placement === "echo") {
    destination = bed.sends.echo;
  } else if (call.placement === "campfire") {
    destination = bed.sends.pans[nearestPanSlot(CAMPFIRE_PAN_WIDTH * listenerPan(listener, campfire.x, campfire.z))]!;
  } else {
    destination = bed.sends.pans[Math.floor(random() * AMBIENCE_PAN_POSITIONS.length) % AMBIENCE_PAN_POSITIONS.length]!;
  }
  scheduleSoundEffect({
    context: output.context,
    destination,
    noise_buffer: output.noise.white,
    definition: call.recipe(random, loudness),
  });
}

/**
 * Schedule a strike's thunder for when it reaches the listener (`now_ms` on
 * the world's clock is `now` on the audio clock); `fade` eases a storm in
 * and out. Thunder already overdue by more than a moment is dropped.
 */
export function playThunder(
  output: ILiveAudioOutput,
  bed: IAmbienceBed,
  strike: ILightningStrike,
  now_ms: number,
  now: number,
  fade: number,
  listener: IAmbienceListener,
  random: () => number,
): boolean {
  const arrives: number = thunderArrivesIn(strike, now_ms);
  const loudness: number = thunderLoudness(thunderNearness(strike), fade);
  if (arrives < -THUNDER_MAX_LATENESS_SECONDS || !(loudness > 0)) {
    return false;
  }
  const start_at: number = now + Math.max(0, arrives);
  const destination = bed.sends.pans[nearestPanSlot(THUNDER_PAN_WIDTH * thunderPan(strike, listener.right_x, listener.right_z))]!;
  const nearness: number = thunderNearness(strike);
  const crack = thunderCrackRecipe(nearness, loudness, random);
  if (crack) {
    scheduleSoundEffect({ context: output.context, destination, noise_buffer: output.noise.white, definition: crack, start_at });
  }
  scheduleSoundEffect({
    context: output.context,
    destination,
    noise_buffer: output.noise.brown,
    definition: thunderRumbleRecipe(nearness, loudness, random),
    start_at,
  });
  return true;
}
