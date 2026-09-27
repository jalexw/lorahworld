// /exit (alias /disconnect) — closes the socket outright rather than walking
// back to the lobby: the server treats the dropped connection like a
// playerLeave, and the client lands on the connect page to pick a server
// again.

import type { IChatCommandDefinition } from "../ChatCommandDefinition";

const exit: IChatCommandDefinition = {
  usage: "/exit",
  description: "Disconnect from the game server.",
  aliases: ["disconnect"],
  run: (_args, { addSystemMessage, disconnect }): void => {
    addSystemMessage("Disconnecting from the game server...");
    disconnect();
  },
};

export default exit;
