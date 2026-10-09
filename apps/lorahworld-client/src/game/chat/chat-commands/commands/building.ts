// /building — switch whether players may change a world's blocks (admin):
// place and break them, till and sow. Every world but the dungeons unless
// one is named — a dungeon's walls stand because building is off there, so
// one is only opened up by name. Persisted, so it also reaches worlds that
// are not loaded when they next boot; a loaded world applies it at once.

import type { SetBuildingResponse } from "@lorahworld/common/SocketEvents";
import {
  BUILDING_SETTINGS,
  isValidBuildingSetting,
  type WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  describeWorldsNotLoaded,
  reportAcknowledgement,
} from "../acknowledged-command";

const BUILDING_USAGE: string = `/building <${BUILDING_SETTINGS.join("|")}> [world]`;

const building: IChatCommandDefinition = {
  usage: BUILDING_USAGE,
  description:
    "Switch whether players may place and break blocks, till and sow (every world but the dungeons unless one is named): enabled or disabled.",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const [rawSetting, world] = args;
    if (!rawSetting) {
      addSystemMessage(`Usage: ${BUILDING_USAGE}`);
      return;
    }
    const setting: string = rawSetting.toLowerCase();
    if (!isValidBuildingSetting(setting)) {
      addSystemMessage(
        `'${rawSetting}' is not a building setting: expected one of ${BUILDING_SETTINGS.join(", ")}.`,
      );
      return;
    }
    reportAcknowledgement<SetBuildingResponse>(
      connection.setBuilding(setting, world as WorldId | undefined, CHAT_COMMAND_ACK_TIMEOUT_MS),
      addSystemMessage,
      {
        refused: "Could not switch building",
        failed: "Switching building failed",
        accepted: (response) =>
          `Building ${response.building} in ${response.worlds.join(", ")}.` +
          describeWorldsNotLoaded(response.worlds, response.live_worlds),
      },
    );
  },
};

export default building;
