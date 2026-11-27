// emote-cooldown.ts
//
// How often one character may emote: the server drops an emote that comes
// sooner than this after their last one, so nobody floods a world (and its
// chat) with them. The client holds back a press inside the cooldown too,
// rather than sending what the server would drop.

import { secondsToTicks } from "@/Combat/combat-constants";

/** The least time between two emotes of one character. */
export const EMOTE_COOLDOWN_SECONDS = 1 as const satisfies number;

/** {@link EMOTE_COOLDOWN_SECONDS} in server ticks. */
export function emoteCooldownTicks(tickrate: number): number {
  return secondsToTicks(EMOTE_COOLDOWN_SECONDS, tickrate);
}

/**
 * Whether a character who last emoted on `last_started_tick` (null: never
 * in this world) may emote on `server_tick`.
 */
export function isEmoteCooldownOver(
  last_started_tick: number | null,
  server_tick: number,
  tickrate: number,
): boolean {
  return (
    last_started_tick === null ||
    server_tick - last_started_tick >= emoteCooldownTicks(tickrate)
  );
}
