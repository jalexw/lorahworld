// /rift — tear a rift to a dungeon open right beside a player (admin):
// the named dungeon, or one rolled like any rift's, whatever the world's
// dungeon portal setting. How to try a dungeon without waiting for a rift
// to open by itself.

import type { OpenDungeonPortalResponse } from "@lorahworld/common/SocketEvents";
import {
  dungeonTypeIds,
  getDungeonTypeDefinition,
  isDungeonTypeId,
  type DungeonTypeId,
} from "@lorahworld/common/Dungeons";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "../acknowledged-command";
import { parsePlayerTargetArgument } from "../arguments";

const RIFT_USAGE: string = `/rift [${dungeonTypeIds.join("|")}] [player]`;

const rift: IChatCommandDefinition = {
  usage: RIFT_USAGE,
  description:
    "Open a rift to a dungeon right beside you (or a named player): the dungeon named, or one at random among those open to that player (the Demon King's Castle only once they have cleared every other dungeon). Works whatever the world's dungeon portal setting.",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    // A first word naming a dungeon picks it; the rest names the player
    const first: string | undefined = args[0]?.toLowerCase();
    const dungeon_type_id: DungeonTypeId | undefined =
      first !== undefined && isDungeonTypeId(first) ? first : undefined;
    const target: string | undefined = parsePlayerTargetArgument(
      dungeon_type_id === undefined ? args : args.slice(1),
    );
    reportAcknowledgement<OpenDungeonPortalResponse>(
      connection.openDungeonPortal(
        {
          ...(dungeon_type_id === undefined ? {} : { dungeon_type_id }),
          ...(target === undefined ? {} : { target }),
        },
        CHAT_COMMAND_ACK_TIMEOUT_MS,
      ),
      addSystemMessage,
      {
        refused: "Could not open a rift",
        failed: "Opening a rift failed",
        accepted: (response) =>
          `A rift to ${getDungeonTypeDefinition(response.dungeon_type_id).display_name} opened beside ${target === undefined ? "you" : response.target.character_name} at (${response.position.join(", ")}).`,
      },
    );
  },
};

export default rift;
