// Emotes — what a character can act out for everyone around them: a wave,
// a bow, a cheer, a dance… The registry (one definition per emote), the
// cooldown between two of a player's emotes and the record the world keeps
// of each player's last one. The server decides whether an emote happens
// (`GameState/simulation/emotes/`) and tells the world (`playerEmoted`);
// the client plays its clip on the performer's rig and words it in the chat.

export { emoteIds, isEmoteId, createEmoteIdSchema } from "./EmoteId";
export type { EmoteId } from "./EmoteId";
export type { EmoteDefinition, EmotePlayback } from "./EmoteDefinition";
export {
  EMOTES,
  getEmoteDefinition,
  listEmotes,
  findEmoteByName,
} from "./registry";
export {
  EMOTE_COOLDOWN_SECONDS,
  emoteCooldownTicks,
  isEmoteCooldownOver,
} from "./emote-cooldown";
export { createPlayerEmoteStateSchema } from "./PlayerEmoteState";
export type { PlayerEmoteState } from "./PlayerEmoteState";
