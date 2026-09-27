// /world — travel to another world (admin). The acknowledgement only means
// the swap started — the server's worldSwapped event then drives the actual
// leave-and-rejoin into the destination world.

import type { SwapWorldResponse } from "@lorahworld/common/SocketEvents";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "../acknowledged-command";
import { parseWorldIdArgument } from "../arguments";

const WORLD_USAGE: string = "/world <world_id> [create]";

const world: IChatCommandDefinition = {
  usage: WORLD_USAGE,
  description: "Travel to another world (add 'create' to make a new one).",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const [rawWorldId, option] = args;
    if (!rawWorldId) {
      addSystemMessage(`Usage: ${WORLD_USAGE}`);
      return;
    }
    const destination: WorldId | null = parseWorldIdArgument(
      rawWorldId,
      addSystemMessage,
    );
    if (destination === null) {
      return;
    }
    const create: boolean = option?.toLowerCase() === "create";
    if (option && !create) {
      addSystemMessage(`Unknown option '${option}'. Usage: ${WORLD_USAGE}`);
      return;
    }
    reportAcknowledgement<SwapWorldResponse>(
      connection.swapWorld(destination, create, CHAT_COMMAND_ACK_TIMEOUT_MS),
      addSystemMessage,
      {
        refused: "Could not swap worlds",
        failed: "Swapping worlds failed",
        accepted: (response) =>
          response.created
            ? `Creating world '${response.world}' and traveling there...`
            : `Traveling to world '${response.world}'...`,
      },
    );
  },
};

export default world;
