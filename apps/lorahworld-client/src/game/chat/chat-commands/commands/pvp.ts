// /pvp — switch whether players may hurt each other in a world (admin):
// with it disabled a player's strikes and damaging projectiles pass
// through the other players. Every world unless one is named. Persisted,
// so it also reaches worlds that are not loaded when they next boot; a
// loaded world applies it at once.

import type { SetPvpResponse } from "@lorahworld/common/SocketEvents";
import {
  PVP_SETTINGS,
  isValidPvpSetting,
  type WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  describeWorldsNotLoaded,
  reportAcknowledgement,
} from "../acknowledged-command";

const PVP_USAGE: string = `/pvp <${PVP_SETTINGS.join("|")}> [world]`;

const pvp: IChatCommandDefinition = {
  usage: PVP_USAGE,
  description:
    "Switch whether players may hurt each other (every world unless one is named): enabled or disabled.",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const [rawSetting, world] = args;
    if (!rawSetting) {
      addSystemMessage(`Usage: ${PVP_USAGE}`);
      return;
    }
    const setting: string = rawSetting.toLowerCase();
    if (!isValidPvpSetting(setting)) {
      addSystemMessage(
        `'${rawSetting}' is not a PvP setting: expected one of ${PVP_SETTINGS.join(", ")}.`,
      );
      return;
    }
    reportAcknowledgement<SetPvpResponse>(
      connection.setPvp(setting, world as WorldId | undefined, CHAT_COMMAND_ACK_TIMEOUT_MS),
      addSystemMessage,
      {
        refused: "Could not switch PvP",
        failed: "Switching PvP failed",
        accepted: (response) =>
          `PvP ${response.pvp} in ${response.worlds.join(", ")}.` +
          describeWorldsNotLoaded(response.worlds, response.live_worlds),
      },
    );
  },
};

export default pvp;
