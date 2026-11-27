// emote-log.ts
//
// What emoting records for the tick pipeline (drained after the inputs):
// a player who acted out an emote, and the way they faced, for the
// broadcast to tell their world.

import type { EmoteId } from "@/Emotes/EmoteId";

/** A player acted out an emote this tick. */
export type TEmotePlayedLogEntry = {
  kind: "emotePlayed";
  uid: string;
  emote_id: EmoteId;
  /** Where they faced, in [-π, π] (see `@/Emotes/emote-facing`). */
  facing_yaw: number;
};

export type TEmoteLogEntry = TEmotePlayedLogEntry;
