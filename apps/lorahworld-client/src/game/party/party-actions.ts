// party-actions.ts
//
// What the chat's party commands and the Players dialog's buttons do, said
// once: send the request, and print in the chat only what went wrong — a
// refusal, or no answer — since what a request did comes back to everyone
// it concerns as a `partyNotice` ("You joined the party.") or, for a
// message, as the party's `partyMessage`.

import type { PartyInviteView, PartyPlayer } from "@lorahworld/common/Parties";
import type {
  InviteToPartyResponse,
  PartyCommandResponse,
} from "@lorahworld/common/SocketEvents";
import type GameServerConnection from "@/lib/GameServerConnection";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "@/game/chat/chat-commands/acknowledged-command";

/** The requests the party sends, on the game server connection. */
export type TPartyConnection = Pick<
  GameServerConnection,
  | "inviteToParty"
  | "answerPartyInvite"
  | "leaveParty"
  | "removeFromParty"
  | "promotePartyLeader"
  | "sendPartyMessage"
>;

/** Where a party action's outcome is printed (the chat's system lines). */
export type TPartyReport = (text: string) => void;

const nothingMore = (): readonly string[] => [];

/** Invite the player named `name` (any case) into the party. */
export function inviteToParty(connection: TPartyConnection, name: string, report: TPartyReport): void {
  reportAcknowledgement<InviteToPartyResponse>(
    connection.inviteToParty({ to: name }, CHAT_COMMAND_ACK_TIMEOUT_MS),
    report,
    { refused: "Could not invite", failed: "Inviting failed", accepted: nothingMore },
  );
}

/** Accept or decline an invitation. A decline is said here: the party hears it, the decliner not. */
export function answerPartyInvite(
  connection: TPartyConnection,
  invite: PartyInviteView,
  accept: boolean,
  report: TPartyReport,
): void {
  reportAcknowledgement<PartyCommandResponse>(
    connection.answerPartyInvite({ party_id: invite.party_id, accept }, CHAT_COMMAND_ACK_TIMEOUT_MS),
    report,
    {
      refused: accept ? "Could not join the party" : "Could not decline",
      failed: accept ? "Joining the party failed" : "Declining failed",
      accepted: () => (accept ? [] : [`You declined ${invite.from.character_name}'s invitation.`]),
    },
  );
}

export function leaveParty(connection: TPartyConnection, report: TPartyReport): void {
  reportAcknowledgement<PartyCommandResponse>(
    connection.leaveParty(CHAT_COMMAND_ACK_TIMEOUT_MS),
    report,
    { refused: "Could not leave the party", failed: "Leaving the party failed", accepted: nothingMore },
  );
}

/** As the leader, remove a member. */
export function removeFromParty(
  connection: TPartyConnection,
  member: PartyPlayer,
  report: TPartyReport,
): void {
  reportAcknowledgement<PartyCommandResponse>(
    connection.removeFromParty({ uid: member.uid }, CHAT_COMMAND_ACK_TIMEOUT_MS),
    report,
    {
      refused: `Could not remove ${member.character_name}`,
      failed: `Removing ${member.character_name} failed`,
      accepted: nothingMore,
    },
  );
}

/** As the leader, hand the lead to a member. */
export function promotePartyLeader(
  connection: TPartyConnection,
  member: PartyPlayer,
  report: TPartyReport,
): void {
  reportAcknowledgement<PartyCommandResponse>(
    connection.promotePartyLeader({ uid: member.uid }, CHAT_COMMAND_ACK_TIMEOUT_MS),
    report,
    {
      refused: `Could not make ${member.character_name} the leader`,
      failed: `Handing on the lead failed`,
      accepted: nothingMore,
    },
  );
}

/** Say something on the party's channel; its line comes back as a `partyMessage`. */
export function sayToParty(connection: TPartyConnection, message: string, report: TPartyReport): void {
  reportAcknowledgement<PartyCommandResponse>(
    connection.sendPartyMessage({ message }, CHAT_COMMAND_ACK_TIMEOUT_MS),
    report,
    { refused: "Could not talk to the party", failed: "Talking to the party failed", accepted: nothingMore },
  );
}
