// /invite — invite a player into your party (forming one around you if you
// have none); the same as /party invite. The rest of the line is their
// name, spaces and all, in any case.

import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import { inviteToParty } from "@/game/party/party-actions";

const INVITE_USAGE: string = "/invite <player>";

const invite: IChatCommandDefinition = {
  usage: INVITE_USAGE,
  description: "Invite a player into your party, forming one if you have none. Tab completes their name.",
  run: (args, { connection, addSystemMessage }): void => {
    const name: string = args.join(" ").trim();
    if (!name) {
      addSystemMessage(`Usage: ${INVITE_USAGE}`);
      return;
    }
    inviteToParty(connection, name, addSystemMessage);
  },
};

export default invite;
