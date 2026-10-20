import type { MobTypeId } from "@lorahworld/common/Combat";
import {
  getDungeonObjectiveDefinition,
  listDungeonTypeDefinitions,
  type DungeonTypeId,
  type IDungeonTypeDefinition,
} from "@lorahworld/common/Dungeons";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import { getLootTableDefinition } from "@lorahworld/common/Structures";
import type { WikiStat } from "./wiki-stat-list";
import { formatPercent } from "./stat-formatting";
import { listDungeonMonsters } from "./dungeon-monster-entries";
import { buildDungeonLayoutWikiStats } from "./dungeon-layout-wiki-stats";

export {
  describeDungeonMonster,
  listDungeonMonsters,
  type IDungeonMonsterEntry,
} from "./dungeon-monster-entries";

export function dungeonWikiAnchorId(dungeon_type_id: DungeonTypeId): string {
  return `dungeon-${dungeon_type_id.replaceAll("_", "-")}`;
}

/** How often a rift leads to this dungeon rather than another. */
export function dungeonRiftShare(definition: IDungeonTypeDefinition): number {
  const total: number = listDungeonTypeDefinitions().reduce(
    (sum, entry) => sum + entry.portal_weight,
    0,
  );
  return total > 0 ? definition.portal_weight / total : 0;
}

/** The dungeons whose monsters include a mob type, for the mob page. */
export function listDungeonsHolding(mob_type_id: MobTypeId): IDungeonTypeDefinition[] {
  return listDungeonTypeDefinitions().filter((definition) =>
    listDungeonMonsters(definition).some((entry) => entry.mob_type_id === mob_type_id),
  );
}

/** The stats the wiki shows for a dungeon, straight from the registry. */
export function buildDungeonWikiStats(definition: IDungeonTypeDefinition): WikiStat[] {
  const objective = getDungeonObjectiveDefinition(definition.objective);
  return [
    ...buildDungeonLayoutWikiStats(definition),
    { label: "Objective", value: objective.display_name, hint: objective.description },
    {
      label: "Walls",
      value: `${getBlockTypeDefinition(definition.wall_block_type).display_name}, ${definition.wall_height} blocks high`,
      hint: "Dungeon walls cannot be broken",
    },
    {
      label: "Hoard",
      value: getLootTableDefinition(definition.hoard_loot).display_name,
      hint: "The loot chest that appears beside the way out once the objective is met",
    },
    {
      label: "Rifts leading here",
      value: formatPercent(dungeonRiftShare(definition)),
      hint: "Of the rifts that open in the overworld",
    },
  ];
}
