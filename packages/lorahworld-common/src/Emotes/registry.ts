// The emote registry, assembled from `emotes/`.

import type { EmoteDefinition } from "./EmoteDefinition";
import { emoteIds, type EmoteId } from "./EmoteId";
import { WAVE_EMOTE } from "./emotes/wave";
import { BOW_EMOTE } from "./emotes/bow";
import { CHEER_EMOTE } from "./emotes/cheer";
import { CLAP_EMOTE } from "./emotes/clap";
import { POINT_EMOTE } from "./emotes/point";
import { SHRUG_EMOTE } from "./emotes/shrug";
import { DANCE_EMOTE } from "./emotes/dance";
import { SIT_EMOTE } from "./emotes/sit";

export const EMOTES: Readonly<Record<EmoteId, EmoteDefinition>> = {
  wave: WAVE_EMOTE,
  bow: BOW_EMOTE,
  cheer: CHEER_EMOTE,
  clap: CLAP_EMOTE,
  point: POINT_EMOTE,
  shrug: SHRUG_EMOTE,
  dance: DANCE_EMOTE,
  sit: SIT_EMOTE,
};

export function getEmoteDefinition(emote_id: EmoteId): EmoteDefinition {
  return EMOTES[emote_id];
}

/** Every emote, in the emote menu's order. */
export function listEmotes(): readonly EmoteDefinition[] {
  return emoteIds.map((emote_id) => EMOTES[emote_id]);
}

/**
 * The emote a name typed into the chat means — its id or one of its
 * aliases, any case — or null when it names none.
 */
export function findEmoteByName(name: string): EmoteDefinition | null {
  const wanted: string = name.trim().toLowerCase();
  if (!wanted) {
    return null;
  }
  for (const emote of listEmotes()) {
    if (emote.id === wanted || emote.aliases.includes(wanted)) {
      return emote;
    }
  }
  return null;
}
