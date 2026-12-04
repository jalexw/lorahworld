// broadcast-block-edits.ts
//
// Blocks placed, broken, changed in place, breaks begun and abandoned, and
// the map editor's edits, to the world. Like the combat log, entries carry
// only what the builder knew; world id, tick and timestamp are stamped here.

import type { TBlockEditLogEntry } from "@lorahworld/common/Blocks";
import type { IBroadcastContext } from "./broadcast-context";
import { dispatchByKind, type TKindHandlers } from "./dispatch-by-kind";

type TBlockEditContext = Pick<IBroadcastContext, "broadcaster" | "world_id" | "server_tick" | "timestamp">;

const BLOCK_EDIT_BROADCASTS: TKindHandlers<TBlockEditLogEntry, TBlockEditContext> = {
  blockPlaced: ({ broadcaster, world_id, server_tick, timestamp }, entry) =>
    broadcaster.blockPlaced({
      type: "blockPlaced",
      world: world_id,
      block: entry.block,
      by_uid: entry.by_uid,
      server_tick,
      server_timestamp: timestamp,
    }),
  blockBroken: ({ broadcaster, world_id, server_tick, timestamp }, entry) =>
    broadcaster.blockBroken({
      type: "blockBroken",
      world: world_id,
      position: entry.position,
      by_uid: entry.by_uid,
      server_tick,
      server_timestamp: timestamp,
    }),
  blockUpdated: ({ broadcaster, world_id, server_tick, timestamp }, entry) =>
    broadcaster.blockUpdated({
      type: "blockUpdated",
      world: world_id,
      block: entry.block,
      by_uid: entry.by_uid,
      server_tick,
      server_timestamp: timestamp,
    }),
  blockBreakingStarted: ({ broadcaster, world_id, server_tick, timestamp }, entry) =>
    broadcaster.blockBreakingStarted({
      type: "blockBreakingStarted",
      world: world_id,
      position: entry.position,
      by_uid: entry.by_uid,
      duration_seconds: entry.duration_seconds,
      server_tick,
      server_timestamp: timestamp,
    }),
  blockBreakingStopped: ({ broadcaster, world_id, server_tick, timestamp }, entry) =>
    broadcaster.blockBreakingStopped({
      type: "blockBreakingStopped",
      world: world_id,
      position: entry.position,
      by_uid: entry.by_uid,
      server_tick,
      server_timestamp: timestamp,
    }),
  mapEdited: ({ broadcaster, world_id, server_tick, timestamp }, entry) =>
    broadcaster.mapEdited({
      type: "mapEdited",
      world: world_id,
      by_uid: entry.by_uid,
      broken: entry.broken,
      placed: entry.placed,
      terrain: entry.terrain.map(({ terrain }) => terrain),
      terrain_chunks: entry.terrain.map(({ chunk }) => chunk),
      server_tick,
      server_timestamp: timestamp,
    }),
};

export function broadcastBlockEdits(
  ctx: TBlockEditContext,
  entries: readonly TBlockEditLogEntry[],
): void {
  dispatchByKind(BLOCK_EDIT_BROADCASTS, ctx, entries);
}
