// /dungeonportals — switch whether rifts to dungeons open (admin), in every
// world but the dungeons unless one is named. Persisted, so it also reaches
// worlds that are not loaded when they next boot; switching it off closes
// the rifts standing open in the loaded ones.

import type { SetDungeonPortalsResponse } from "@lorahworld/common/SocketEvents";
import {
  isValidDungeonPortalsSetting,
  DUNGEON_PORTALS_SETTINGS,
  type WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  describeWorldsNotLoaded,
  reportAcknowledgement,
} from "../acknowledged-command";

const DUNGEONPORTALS_USAGE: string = `/dungeonportals <${DUNGEON_PORTALS_SETTINGS.join("|")}> [world]`;

const dungeonportals: IChatCommandDefinition = {
  usage: DUNGEONPORTALS_USAGE,
  description:
    "Switch whether rifts to dungeons open near players (every world unless one is named): enabled, or disabled (which also closes the rifts standing open).",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const [rawSetting, world] = args;
    if (!rawSetting) {
      addSystemMessage(`Usage: ${DUNGEONPORTALS_USAGE}`);
      return;
    }
    const dungeon_portals: string = rawSetting.toLowerCase();
    if (!isValidDungeonPortalsSetting(dungeon_portals)) {
      addSystemMessage(
        `'${rawSetting}' is not a dungeon portal setting: expected one of ${DUNGEON_PORTALS_SETTINGS.join(", ")}.`,
      );
      return;
    }
    reportAcknowledgement<SetDungeonPortalsResponse>(
      connection.setDungeonPortals(
        dungeon_portals,
        world as WorldId | undefined,
        CHAT_COMMAND_ACK_TIMEOUT_MS,
      ),
      addSystemMessage,
      {
        refused: "Could not set dungeon portals",
        failed: "Setting dungeon portals failed",
        accepted: (response) =>
          `Dungeon portals ${response.dungeon_portals} in ${response.worlds.join(", ")}.` +
          describeWorldsNotLoaded(response.worlds, response.live_worlds),
      },
    );
  },
};

export default dungeonportals;
