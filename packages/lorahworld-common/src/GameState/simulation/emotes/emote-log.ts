// emote-log.ts
//
// What emoting records for the tick pipeline (drained after the inputs):
// a player who acted out an emote, for the broadcast to tell their world.

import type { EmoteId } from "@/Emotes/EmoteId";

/** A player acted out an emote this tick. */
export type TEmotePlayedLogEntry = {
  kind: "emotePlayed";
  uid: string;
  emote_id: EmoteId;
};

export type TEmoteLogEntry = TEmotePlayedLogEntry;
