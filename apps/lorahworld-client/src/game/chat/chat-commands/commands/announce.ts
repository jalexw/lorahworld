// /announce — send a message to every player on the server, from the server
// rather than from your character (admin). Everyone connected, lobby
// included, sees it as "[SERVER] message"; the result line says how many
// players it reached.

import type { SendServerAnnouncementResponse } from "@lorahworld/common/SocketEvents";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "../acknowledged-command";

const ANNOUNCE_USAGE: string = "/announce <message>";

const announce: IChatCommandDefinition = {
  usage: ANNOUNCE_USAGE,
  description: "Send a message to every player on the server, as [SERVER].",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const message: string = args.join(" ").trim();
    if (!message) {
      addSystemMessage(`Usage: ${ANNOUNCE_USAGE}`);
      return;
    }
    reportAcknowledgement<SendServerAnnouncementResponse>(
      connection.sendServerAnnouncement({ message }, CHAT_COMMAND_ACK_TIMEOUT_MS),
      addSystemMessage,
      {
        refused: "Could not announce",
        failed: "Announcing failed",
        accepted: (response) =>
          `Announced to ${response.recipients} ${response.recipients === 1 ? "player" : "players"}.`,
      },
    );
  },
};

export default announce;
