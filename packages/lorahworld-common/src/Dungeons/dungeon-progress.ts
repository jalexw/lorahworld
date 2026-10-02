// dungeon-progress.ts
//
// How far a dungeon world has been cleared, in numbers: its roster's size
// (from its layout — for a procedural dungeon, rolled from the world id)
// and how many of them are slain. What the HUD's dungeon panel, the admin
// worlds page and `/worlds` all show.

import type { WorldId } from "@/WorldDefinition";
import { hashStringToSeed } from "@/Terrain/ChunkTerrainGenerator/noise";
import type { WorldDungeon } from "./DungeonState";
import { resolveDungeonLayout } from "./resolve-dungeon-layout";

export interface IDungeonProgressSummary {
  monsters_total: number;
  monsters_slain: number;
  cleared: boolean;
}

export function summarizeDungeonProgress(
  world_id: WorldId,
  dungeon: Pick<WorldDungeon, "dungeon_type_id" | "slain_spawn_ids" | "cleared">,
): IDungeonProgressSummary {
  const monsters_total: number = resolveDungeonLayout(
    dungeon.dungeon_type_id,
    hashStringToSeed(world_id),
  ).monsters.length;
  return {
    monsters_total,
    monsters_slain: Math.min(monsters_total, dungeon.slain_spawn_ids.length),
    cleared: dungeon.cleared,
  };
}
