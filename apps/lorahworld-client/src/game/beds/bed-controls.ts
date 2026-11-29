"use client";

// bed-controls.ts
//
// The right click's bed half (see bed-right-click.ts for the rule): if the
// crosshair rests on a bed within reach, ask the server to make it our
// spawn point here — ahead of whatever the held item would do. The server
// answers with `spawnPointUpdated` (`useHandleSpawnPointEvents`), which
// chimes and says so.

import computeAimedWorldTarget from "@/game/world/blocks/aimed-block-target";
import useBlocksStore from "@/stores/useBlocksStore";
import { blockAtCell } from "@/stores/block-chunks";
import type GameServerConnection from "@/lib/GameServerConnection";
import { resolveBedRightClick } from "./bed-right-click";

/** Ask to sleep in the aimed bed; false (and nothing sent) when no bed is aimed at. */
export function sleepInAimedBed(uid: string, connection: GameServerConnection | null): boolean {
  const { block_chunks } = useBlocksStore.getState();
  const bed = resolveBedRightClick(computeAimedWorldTarget(uid), (x, y, z) =>
    blockAtCell(block_chunks, x, y, z),
  );
  if (!bed) {
    return false;
  }
  connection?.sleepInBed({ type: "sleepInBed", uid, position: bed.cell, timestamp: Date.now() });
  return true;
}

export default sleepInAimedBed;
