// /suicide — fire and forget: the server drops us to zero health and the
// ordinary death screen and respawn countdown follow from its broadcasts, so
// there is nothing to print beyond confirming the request went out.

import type { IChatCommandDefinition } from "../ChatCommandDefinition";

const suicide: IChatCommandDefinition = {
  usage: "/suicide",
  description: "Kill your character and respawn.",
  run: (_args, { connection, uid, addSystemMessage }): void => {
    connection.suicide({ type: "suicide", uid, timestamp: Date.now() });
    addSystemMessage("Respawning...");
  },
};

export default suicide;
