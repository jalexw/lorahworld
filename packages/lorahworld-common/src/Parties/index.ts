// Parties — players banding together. A party is a handful of players
// (MAX_PARTY_SIZE) who invited each other in: they talk on their own chat
// channel, see each other's health on the HUD and the map, share their
// auras and party heals, cannot hurt one another, and share the credit of
// the kills they make together toward their quests. Parties are the
// server's main thread's (they span worlds, like whispers — see the game
// server's `parties/`); each world only hears which party each of its
// players is in (`GameState/simulation/parties.ts`). This module holds the
// rules, the views the server sends and the notices it words changes with.

export {
  MAX_PARTY_SIZE,
  PARTY_INVITE_TTL_MS,
  PARTY_OFFLINE_GRACE_MS,
  PARTY_SHARE_RADIUS,
} from "./party-rules";
export {
  createPartyPlayerSchema,
  createPartyMemberViewSchema,
  createPartyViewSchema,
  createPartyInviteViewSchema,
} from "./PartyView";
export type {
  PartyPlayer,
  PartyMemberView,
  PartyView,
  PartyInviteView,
} from "./PartyView";
export { createPartyNoticeSchema, describePartyNotice } from "./PartyNotice";
export type { PartyNotice, PartyNoticeKind } from "./PartyNotice";
