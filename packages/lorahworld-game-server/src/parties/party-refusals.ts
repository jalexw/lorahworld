// party-refusals.ts
//
// What a party command's acknowledgement says when the server refuses it:
// shown to the player as it is, so worded for them.

import { CHAT_MESSAGE_MAX_LENGTH } from "@lorahworld/common/SocketEvents";
import { MAX_PARTY_SIZE } from "@lorahworld/common/Parties";

export const PARTY_REFUSALS = {
  not_authenticated: "Not authenticated.",
  invalid: "That party command was not understood.",
  invalid_message: `A party message must be 1 to ${CHAT_MESSAGE_MAX_LENGTH} characters long.`,
  not_in_world: "Join the game first.",
  unavailable: "Parties are not available on this server.",
  no_such_player: (to: string): string => `No player named '${to}' is playing right now.`,
  self_invite: "You cannot invite yourself.",
  already_in_party: (name: string): string => `${name} is already in a party.`,
  party_full: `The party is full: ${MAX_PARTY_SIZE} at most, invitations included.`,
  no_invite: "That invitation is no longer open.",
  in_another_party: "Leave your party before joining another.",
  not_in_party: "You are not in a party.",
  not_leader: "Only the party's leader can do that.",
  not_a_member: "They are not in your party.",
  remove_self: "To leave the party, use /party leave.",
  already_leader: "You already lead the party.",
} as const;
