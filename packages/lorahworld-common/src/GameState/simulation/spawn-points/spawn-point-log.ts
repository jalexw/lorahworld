// spawn-point-log.ts
//
// What the spawn points record for the tick pipeline: a player's spawn
// point in this world changed — a bed made theirs, or found gone when they
// woke — or a joining player needs to hear theirs. Drained once a tick and
// sent to that player alone (`spawnPointUpdated`).

import type { BlockCellPosition } from "@/Blocks/Block";

export type TSpawnPointLogEntry = {
  kind: "spawnPointUpdated";
  uid: string;
  /** The bed's cell, or null for the world's spawn. */
  position: BlockCellPosition | null;
  reason: "set" | "bed_missing" | "restored";
};
