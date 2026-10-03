// dungeon-progress.ts
//
// How far a dungeon world has been cleared, in numbers: its roster's size
// (from its layout — for a procedural dungeon, rolled from the world id),
// how many of them are slain, and how its objective stands — how many of
// the monsters it targets (all of them, or the bosses) have fallen and
// which are still standing. What the HUD's dungeon panel, the arrival
// greeting, the admin worlds page and `/worlds` all show.

import type { WorldId } from "@/WorldDefinition";
import type { MobTypeId } from "@/Combat/MobType";
import { hashStringToSeed } from "@/Terrain/ChunkTerrainGenerator/noise";
import type { WorldDungeon } from "./DungeonState";
import type { IDungeonLayout } from "./DungeonLayout";
import type { DungeonObjectiveId } from "./objectives/DungeonObjective";
import { dungeonObjectiveTargets } from "./objectives/registry";
import { getDungeonTypeDefinition } from "./dungeons/registry";
import { resolveDungeonLayout } from "./resolve-dungeon-layout";

export interface IDungeonProgressSummary {
  objective_id: DungeonObjectiveId;
  monsters_total: number;
  monsters_slain: number;
  /** How many monsters the objective asks to be slain, and how many are. */
  targets_total: number;
  targets_slain: number;
  /** The mob type of each objective target still standing (one per monster). */
  targets_remaining: MobTypeId[];
  cleared: boolean;
}

/** The summary from a resolved layout (pure; see {@link summarizeDungeonProgress}). */
export function summarizeDungeonLayoutProgress(
  layout: Pick<IDungeonLayout, "monsters">,
  objective_id: DungeonObjectiveId,
  dungeon: Pick<WorldDungeon, "slain_spawn_ids" | "cleared">,
): IDungeonProgressSummary {
  const slain = new Set<number>(dungeon.slain_spawn_ids);
  const monsters_total: number = layout.monsters.length;
  const targets = dungeonObjectiveTargets(objective_id, layout);
  const remaining = dungeon.cleared ? [] : targets.filter((target) => !slain.has(target.spawn_id));
  return {
    objective_id,
    monsters_total,
    monsters_slain: layout.monsters.filter((monster) => slain.has(monster.spawn_id)).length,
    targets_total: targets.length,
    targets_slain: targets.length - remaining.length,
    targets_remaining: remaining.map((target) => target.mob_type_id),
    cleared: dungeon.cleared,
  };
}

export function summarizeDungeonProgress(
  world_id: WorldId,
  dungeon: Pick<WorldDungeon, "dungeon_type_id" | "slain_spawn_ids" | "cleared">,
): IDungeonProgressSummary {
  return summarizeDungeonLayoutProgress(
    resolveDungeonLayout(dungeon.dungeon_type_id, hashStringToSeed(world_id)),
    getDungeonTypeDefinition(dungeon.dungeon_type_id).objective,
    dungeon,
  );
}
