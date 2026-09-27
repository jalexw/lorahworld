// /ondeath — set what a killed player's inventory does (admin). Persisted, so
// it also reaches worlds that are not loaded when they next boot; a loaded
// world applies it to its very next death.

import type { SetInventoryOnDeathResponse } from "@lorahworld/common/SocketEvents";
import {
  isValidInventoryOnDeathSetting,
  INVENTORY_ON_DEATH_SETTINGS,
  type WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  describeWorldsNotLoaded,
  reportAcknowledgement,
} from "../acknowledged-command";

const ONDEATH_USAGE: string = `/ondeath <${INVENTORY_ON_DEATH_SETTINGS.join("|")}> [world]`;

const ondeath: IChatCommandDefinition = {
  usage: ONDEATH_USAGE,
  description:
    "Set what a player's inventory does when they die (every world unless one is named): keep_all, drop_all, or keep_equipment (resources drop, gear stays).",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const [rawSetting, world] = args;
    if (!rawSetting) {
      addSystemMessage(`Usage: ${ONDEATH_USAGE}`);
      return;
    }
    const inventory_on_death: string = rawSetting.toLowerCase();
    if (!isValidInventoryOnDeathSetting(inventory_on_death)) {
      addSystemMessage(
        `'${rawSetting}' is not an inventory-on-death rule: expected one of ${INVENTORY_ON_DEATH_SETTINGS.join(", ")}.`,
      );
      return;
    }
    reportAcknowledgement<SetInventoryOnDeathResponse>(
      connection.setInventoryOnDeath(
        inventory_on_death,
        world as WorldId | undefined,
        CHAT_COMMAND_ACK_TIMEOUT_MS,
      ),
      addSystemMessage,
      {
        refused: "Could not set inventory on death",
        failed: "Setting inventory on death failed",
        accepted: (response) =>
          `Set inventory on death to ${response.inventory_on_death} in ${response.worlds.join(", ")}.` +
          describeWorldsNotLoaded(response.worlds, response.live_worlds),
      },
    );
  },
};

export default ondeath;
