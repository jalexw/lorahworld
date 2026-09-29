// /mobs — set mob spawning (admin). Persisted, so it also reaches worlds that
// are not loaded when they next boot; a loaded world turned peaceful drops
// its monsters at once (its animals stay), one turned no-mobs every mob.

import type { SetMobSpawningResponse } from "@lorahworld/common/SocketEvents";
import {
  isValidMobSpawningSetting,
  MOB_SPAWNING_SETTINGS,
  type WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  describeWorldsNotLoaded,
  reportAcknowledgement,
} from "../acknowledged-command";

const MOBS_USAGE: string = `/mobs <${MOB_SPAWNING_SETTINGS.join("|")}> [world]`;

const mobs: IChatCommandDefinition = {
  usage: MOBS_USAGE,
  description:
    "Set mob spawning (every world unless one is named): 'peaceful' keeps only the animals and clears existing monsters; 'no-mobs' clears every mob.",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const [rawSetting, world] = args;
    if (!rawSetting) {
      addSystemMessage(`Usage: ${MOBS_USAGE}`);
      return;
    }
    const mob_spawning: string = rawSetting.toLowerCase();
    if (!isValidMobSpawningSetting(mob_spawning)) {
      addSystemMessage(
        `'${rawSetting}' is not a mob spawning setting: expected one of ${MOB_SPAWNING_SETTINGS.join(", ")}.`,
      );
      return;
    }
    reportAcknowledgement<SetMobSpawningResponse>(
      connection.setMobSpawning(
        mob_spawning,
        world as WorldId | undefined,
        CHAT_COMMAND_ACK_TIMEOUT_MS,
      ),
      addSystemMessage,
      {
        refused: "Could not set mob spawning",
        failed: "Setting mob spawning failed",
        accepted: (response) =>
          `Set mob spawning to ${response.mob_spawning} in ${response.worlds.join(", ")}.` +
          describeWorldsNotLoaded(response.worlds, response.live_worlds),
      },
    );
  },
};

export default mobs;
