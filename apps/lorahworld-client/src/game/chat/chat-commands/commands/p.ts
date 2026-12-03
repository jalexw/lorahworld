// /p — talk to your party: only its members see the message, wherever on
// the server they are playing. The line comes back from the server as the
// party's message, like every other member's copy.

import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import { sayToParty } from "@/game/party/party-actions";

const P_USAGE: string = "/p <message>";

const p: IChatCommandDefinition = {
  usage: P_USAGE,
  description: "Talk to your party — only its members see it, in any world.",
  aliases: ["pc"],
  run: (args, { connection, addSystemMessage }): void => {
    const message: string = args.join(" ").trim();
    if (!message) {
      addSystemMessage(`Usage: ${P_USAGE}`);
      return;
    }
    sayToParty(connection, message, addSystemMessage);
  },
};

export default p;
