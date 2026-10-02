// /worlds — list every world stored on the server (admin), one line each:
// its id (and name, when it differs), terrain generator, atmosphere, how far
// a dungeon world is cleared, and whether it is running, with how many
// players. The same queryWorlds
// listing the admin worlds page shows; any id it prints works with
// /world <id> and as a portal destination.

import type {
  QueryWorldsResponse,
  WorldOverview,
} from "@lorahworld/common/SocketEvents";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import { describeWorldDungeon } from "@/lib/world-dungeon-label";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "../acknowledged-command";

function describeWorldStatus(overview: WorldOverview): string {
  if (!overview.is_loaded) {
    return "not loaded";
  }
  const count: number = overview.player_count;
  if (count === 0) {
    return "loaded, no players";
  }
  return `loaded, ${count} ${count === 1 ? "player" : "players"}`;
}

/** One line per world, by id. */
export function describeWorldListing(
  worlds: readonly WorldOverview[],
): string[] {
  if (worlds.length === 0) {
    return ["No worlds are stored on this server."];
  }
  const sorted: WorldOverview[] = [...worlds].sort((a, b) =>
    a.world.id.localeCompare(b.world.id),
  );
  return [
    `${worlds.length} ${worlds.length === 1 ? "world" : "worlds"} on this server:`,
    ...sorted.map((overview): string => {
      const { id, name, terrain_generator, atmosphere } = overview.world;
      const label: string = name === id ? id : `${id} ("${name}")`;
      const dungeon: string = overview.dungeon
        ? `, dungeon (${describeWorldDungeon(id, overview.dungeon).label})`
        : "";
      return `  ${label} — ${terrain_generator}, ${atmosphere}${dungeon}, ${describeWorldStatus(overview)}`;
    }),
  ];
}

const worlds: IChatCommandDefinition = {
  usage: "/worlds",
  description: "List every world on the server and who is in it.",
  adminOnly: true,
  run: (_args, { connection, addSystemMessage }): void => {
    reportAcknowledgement<QueryWorldsResponse>(
      connection.queryWorlds(CHAT_COMMAND_ACK_TIMEOUT_MS),
      addSystemMessage,
      {
        refused: "Could not list worlds",
        failed: "Listing worlds failed",
        accepted: (response) => describeWorldListing(response.worlds),
      },
    );
  },
};

export default worlds;
