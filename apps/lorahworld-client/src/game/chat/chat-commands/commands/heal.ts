// /heal — restore a player's health (admin). The acknowledgement is the game
// loop's real outcome (healed, or why not — dead, not spawned...).

import type { HealPlayerResponse } from "@lorahworld/common/SocketEvents";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "../acknowledged-command";
import { parsePlayerTargetArgument } from "../arguments";

const heal: IChatCommandDefinition = {
  usage: "/heal [player]",
  description:
    "Restore a player's health to full (yourself unless a player is named).",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const target: string | undefined = parsePlayerTargetArgument(args);
    reportAcknowledgement<HealPlayerResponse>(
      connection.healPlayer(
        target === undefined ? {} : { target },
        CHAT_COMMAND_ACK_TIMEOUT_MS,
      ),
      addSystemMessage,
      {
        refused: "Could not heal",
        failed: "Healing failed",
        accepted: (response) => {
          const who: string =
            target === undefined ? "you" : response.target.character_name;
          return `Healed ${who} to ${response.health}/${response.max_health}.`;
        },
      },
    );
  },
};

export default heal;
