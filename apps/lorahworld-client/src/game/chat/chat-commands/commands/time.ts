// /time — set the time of day (admin). Persisted, so unloaded worlds pick it
// up on boot; the server refuses non-admins and the refusal is printed.

import type { SetTimeResponse } from "@lorahworld/common/SocketEvents";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "../acknowledged-command";
import { NAMED_TIMES_OF_DAY, parseDaylightCycleArgument } from "../arguments";

const TIME_USAGE: string = `/time <${Object.keys(NAMED_TIMES_OF_DAY).join("|")}|0..1> [world]`;

const time: IChatCommandDefinition = {
  usage: TIME_USAGE,
  description: "Set the time of day (every world unless one is named).",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const [rawDaylightCycle, world] = args;
    if (!rawDaylightCycle) {
      addSystemMessage(`Usage: ${TIME_USAGE}`);
      return;
    }
    const daylight_cycle: number | null =
      parseDaylightCycleArgument(rawDaylightCycle);
    if (daylight_cycle === null) {
      addSystemMessage(
        `'${rawDaylightCycle}' is not a time of day: pass a name (e.g. noon) or a daylight cycle value between 0 and 1.`,
      );
      return;
    }
    reportAcknowledgement<SetTimeResponse>(
      connection.setTime(
        daylight_cycle,
        world as WorldId | undefined,
        CHAT_COMMAND_ACK_TIMEOUT_MS,
      ),
      addSystemMessage,
      {
        refused: "Could not set the time",
        failed: "Setting the time failed",
        accepted: (response) =>
          `Set the time to ${response.daylight_cycle} in ${response.worlds.join(", ")}.`,
      },
    );
  },
};

export default time;
