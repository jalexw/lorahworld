// water-splash-requests.ts
//
// Splashes asked for by something other than a body breaking the water —
// a fish biting at a float, a float landing — for `WaterEffects` to spray
// and ring like a body's (it drains them every frame). The asker plays any
// sound itself.

import type { ISplash } from "./splashes";

export type TWaterSplashRequest = Pick<ISplash, "x" | "z" | "level" | "strength">;

/** More than this many waiting (the scene not drawing) and the oldest are dropped. */
const MAX_PENDING_SPLASHES = 32;

const pending: TWaterSplashRequest[] = [];

export function requestWaterSplash(splash: TWaterSplashRequest): void {
  pending.push(splash);
  if (pending.length > MAX_PENDING_SPLASHES) {
    pending.splice(0, pending.length - MAX_PENDING_SPLASHES);
  }
}

/** Every splash asked for since the last drain. */
export function drainWaterSplashRequests(): TWaterSplashRequest[] {
  return pending.splice(0, pending.length);
}
