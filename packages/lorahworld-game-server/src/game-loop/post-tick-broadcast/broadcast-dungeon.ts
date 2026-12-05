// broadcast-dungeon.ts
//
// The dungeon's part of the broadcast (dungeon worlds only): its progress
// (`dungeonStatus`) to the world whenever it changed — once a tick, however
// many monsters fell — and to each player arriving with a greeting, and the
// lines the dungeon steps wrote for the chat.

import {
  dungeonStatusForState,
  type TDungeonLogEntry,
} from "@lorahworld/common/GameState";
import {
  getDungeonObjectiveDefinition,
  getDungeonTypeDefinition,
  type DungeonTypeId,
  type IDungeonProgressSummary,
} from "@lorahworld/common/Dungeons";
import type { IBroadcastContext } from "./broadcast-context";
import { sendServerMessage } from "./server-message";

type TDungeonContext = Pick<IBroadcastContext, "broadcaster" | "state" | "world_id" | "server_tick" | "timestamp">;

/** What a player arriving in a dungeon is told: where they are, and what to do. */
export function dungeonArrivalMessage(
  dungeon_type_id: DungeonTypeId,
  status: IDungeonProgressSummary,
): string {
  const name: string = getDungeonTypeDefinition(dungeon_type_id).display_name;
  return status.cleared
    ? `You have entered ${name}. It has been cleared — the rift back out stands open.`
    : `You have entered ${name}. ${getDungeonObjectiveDefinition(status.objective_id).describeGoal(status.targets_remaining)}`;
}

/** The dungeon's progress, to one arriving player or the whole world. */
function sendDungeonStatus(ctx: TDungeonContext, to_uid?: string): void {
  const { state } = ctx;
  const status = dungeonStatusForState(state);
  if (!status || !state.dungeon) {
    return;
  }
  ctx.broadcaster.dungeonStatus(
    {
      type: "dungeonStatus",
      world: ctx.world_id,
      dungeon_type_id: state.dungeon.dungeon_type_id,
      ...status,
      server_tick: ctx.server_tick,
      server_timestamp: ctx.timestamp,
    },
    to_uid,
  );
}

export function broadcastDungeonLog(ctx: TDungeonContext, entries: readonly TDungeonLogEntry[]): void {
  let progressed = false;
  for (const entry of entries) {
    if (entry.kind === "dungeonProgress") {
      progressed = true;
    } else if (entry.kind === "worldMessage") {
      // To the players it names, or (no list) the whole world
      for (const uid of entry.to_uids ?? [undefined]) {
        sendServerMessage(ctx, entry.message, uid);
      }
    }
  }
  if (progressed) {
    sendDungeonStatus(ctx);
  }
}

export function greetDungeonArrival(ctx: TDungeonContext, uid: string): void {
  const { state } = ctx;
  const status = dungeonStatusForState(state);
  if (!status || !state.dungeon) {
    return;
  }
  sendServerMessage(ctx, dungeonArrivalMessage(state.dungeon.dungeon_type_id, status), uid);
  sendDungeonStatus(ctx, uid);
}
