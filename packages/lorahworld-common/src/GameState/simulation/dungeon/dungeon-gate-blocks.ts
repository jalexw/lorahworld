// dungeon-gate-blocks.ts
//
// Putting a rift's arch up and taking it down again, on a live game state.
// Both are the world's own doing, so the edits carry no player and are
// ephemeral: broadcast like any block edit but never persisted — a rift
// lives only as long as its world runs (see `@/Dungeons`).

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import {
  getWorldBlock,
  removeWorldBlock,
  setWorldBlock,
} from "@/Blocks/WorldBlockData";
import {
  dungeonGateBlocks,
  dungeonGateLayout,
  type IDungeonGatePlan,
} from "@/Dungeons/dungeon-gate";
import type { WorldId } from "@/WorldDefinition";

/**
 * Raise the arch's blocks in every one of its cells that is empty (a cell a
 * player has built in keeps their block). Returns how many were placed.
 */
export function placeDungeonGate(
  state: ILorahworldServerGameState,
  chunk_size: number,
  plan: IDungeonGatePlan,
  destination: WorldId,
  logBlockEdit: (entry: TBlockEditLogEntry) => void,
): number {
  let placed = 0;
  for (const block of dungeonGateBlocks(plan, destination)) {
    if (getWorldBlock(state.blocks, block.position)) {
      continue;
    }
    setWorldBlock(state.blocks, block, chunk_size);
    logBlockEdit({ kind: "blockPlaced", block, by_uid: null, ephemeral: true });
    placed += 1;
  }
  return placed;
}

/** Take down whatever of the arch still stands (only the arch's own blocks). */
export function removeDungeonGate(
  state: ILorahworldServerGameState,
  chunk_size: number,
  plan: IDungeonGatePlan,
  logBlockEdit: (entry: TBlockEditLogEntry) => void,
): void {
  for (const { cell, block_type } of dungeonGateLayout(plan)) {
    if (getWorldBlock(state.blocks, cell)?.block_type !== block_type) {
      continue;
    }
    removeWorldBlock(state.blocks, cell, chunk_size);
    logBlockEdit({ kind: "blockBroken", position: cell, by_uid: null, ephemeral: true });
  }
}

/** Whether the arch's rift stands in its cell, leading where it should. */
export function isDungeonGateOpen(
  state: ILorahworldServerGameState,
  plan: IDungeonGatePlan,
  destination: WorldId,
): boolean {
  const rift = getWorldBlock(state.blocks, plan.anchor);
  return rift?.block_type === "DUNGEON_PORTAL" && rift.portal_destination === destination;
}
