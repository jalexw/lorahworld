// /party — the local player's party: with nothing after it, who is in it
// and the invitations waiting; `invite`, `accept` / `decline` (an
// invitation, by its sender's name when there are several), `leave`, and
// for the leader `kick` and `leader` (a member, by name). Names keep their
// spaces and match in any case. What each did comes back from the server
// as a party notice in the chat.

import type { PartyInviteView, PartyView } from "@lorahworld/common/Parties";
import usePartyStore from "@/stores/usePartyStore";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  answerPartyInvite,
  inviteToParty,
  leaveParty,
  promotePartyLeader,
  removeFromParty,
} from "@/game/party/party-actions";
import { choosePartyInvite, findPartyMemberByName, joinNames } from "@/game/party/party-lookup";
import { describePartyRoster } from "@/game/party/party-roster";

const PARTY_USAGE: string = "/party [invite|accept|decline|leave|kick|leader] [player]";

/** What the command reads: the party store and the world the local player is in. */
export interface IPartyCommandSources {
  party: PartyView | null;
  invites: readonly PartyInviteView[];
  world: string | null;
}

function readPartySources(): IPartyCommandSources {
  const { party, invites } = usePartyStore.getState();
  return { party, invites, world: useJoinedWorldStore.getState().world };
}

export const PARTY_SUBCOMMAND_HELP: readonly string[] = [
  "/party — who is in your party, and the invitations waiting on you",
  "/party invite <player> (or /invite <player>) — invite someone, forming a party if you have none",
  "/party accept [player] · /party decline [player] — answer an invitation",
  "/party leave — leave your party",
  "/party kick <player> · /party leader <player> — the leader removes a member, or hands on the lead",
  "/p <message> — talk to your party",
];

/** Built with where the party is read from (the stores; a test's own). */
export function createPartyChatCommand(
  readSources: () => IPartyCommandSources = readPartySources,
): IChatCommandDefinition {
  return {
    usage: PARTY_USAGE,
    description:
      "Your party: who is in it, or invite, accept, decline, leave, kick or hand on the lead. Members share auras and quest kills and can't hurt each other.",
    run: (args, { connection, uid, addSystemMessage }): void => {
      const [subcommand = "", ...rest] = args;
      const name: string = rest.join(" ").trim();
      const { party, invites, world } = readSources();
      switch (subcommand.toLowerCase()) {
        case "":
        case "list":
        case "who": {
          for (const line of describePartyRoster(party, invites, uid, world)) {
            addSystemMessage(line);
          }
          return;
        }
        case "invite": {
          if (!name) {
            addSystemMessage("Usage: /party invite <player>");
            return;
          }
          inviteToParty(connection, name, addSystemMessage);
          return;
        }
        case "accept":
        case "join":
        case "decline": {
          const accept: boolean = subcommand.toLowerCase() !== "decline";
          const choice = choosePartyInvite(invites, name);
          if (choice.ok) {
            answerPartyInvite(connection, choice.invite, accept, addSystemMessage);
          } else if (choice.reason === "none") {
            addSystemMessage("Nobody has invited you to a party.");
          } else if (choice.reason === "unknown") {
            addSystemMessage(`You have no invitation from ${name}.`);
          } else {
            const from: string = joinNames(invites.map((invite) => invite.from.character_name));
            addSystemMessage(
              `You have invitations from ${from} — say whose: /party ${accept ? "accept" : "decline"} <player>.`,
            );
          }
          return;
        }
        case "leave":
        case "quit": {
          leaveParty(connection, addSystemMessage);
          return;
        }
        case "kick":
        case "remove":
        case "leader":
        case "promote": {
          const promote: boolean = ["leader", "promote"].includes(subcommand.toLowerCase());
          if (!name) {
            addSystemMessage(`Usage: /party ${promote ? "leader" : "kick"} <player>`);
            return;
          }
          if (party === null) {
            addSystemMessage("You're not in a party.");
            return;
          }
          const member = findPartyMemberByName(party, name);
          if (!member) {
            addSystemMessage(`Nobody in your party is called ${name}.`);
            return;
          }
          (promote ? promotePartyLeader : removeFromParty)(connection, member, addSystemMessage);
          return;
        }
        default: {
          for (const line of PARTY_SUBCOMMAND_HELP) {
            addSystemMessage(line);
          }
        }
      }
    },
  };
}

export default createPartyChatCommand();
