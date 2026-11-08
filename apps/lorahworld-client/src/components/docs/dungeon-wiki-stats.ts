import type { MobTypeId } from "@lorahworld/common/Combat";
import {
  dungeonsToClearForRift,
  getDungeonObjectiveDefinition,
  getDungeonTypeDefinition,
  listDungeonTypeDefinitions,
  listRiftDungeonTypes,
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

/**
 * How often a rift leads to this dungeon rather than another: among the
 * dungeons open to everyone for most, and — for one a player has to unlock
 * (the Demon King's Castle) — among every dungeon, as it is for a player
 * who has unlocked it.
 */
export function dungeonRiftShare(definition: IDungeonTypeDefinition): number {
  const pool: readonly IDungeonTypeDefinition[] = definition.portal_unlock
    ? listRiftDungeonTypes()
    : listRiftDungeonTypes().filter((entry) => !entry.portal_unlock);
  const total: number = pool.reduce((sum, entry) => sum + entry.portal_weight, 0);
  return total > 0 ? definition.portal_weight / total : 0;
}

/** The share of an open-to-all dungeon once every locked one has opened too. */
export function dungeonRiftShareOnceAllUnlocked(definition: IDungeonTypeDefinition): number {
  const total: number = listRiftDungeonTypes().reduce((sum, entry) => sum + entry.portal_weight, 0);
  return total > 0 ? definition.portal_weight / total : 0;
}

/** "The Old Crypt, The Catacombs and The Barrow". */
function nameDungeons(ids: readonly DungeonTypeId[]): string {
  const names: string[] = ids.map((id) => getDungeonTypeDefinition(id).display_name);
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/** The rift rows: how often a rift leads here, and — for a locked dungeon — whom it opens to. */
function buildDungeonRiftWikiStats(definition: IDungeonTypeDefinition): WikiStat[] {
  const required: DungeonTypeId[] = dungeonsToClearForRift(definition);
  if (required.length > 0) {
    return [
      {
        label: "Opens to",
        value: `Only a player who has cleared ${nameDungeons(required)}`,
        hint: "A random rift leads here only when it opens near someone who has cleared every other dungeon; an admin's /rift can still name it",
      },
      {
        label: "Rifts leading here",
        value: formatPercent(dungeonRiftShare(definition)),
        hint: "Of the rifts that open near such a player",
      },
    ];
  }
  const locked: boolean = listRiftDungeonTypes().some((entry) => entry.portal_unlock);
  return [
    {
      label: "Rifts leading here",
      value: formatPercent(dungeonRiftShare(definition)),
      hint: locked
        ? `Of the rifts that open in the overworld — ${formatPercent(dungeonRiftShareOnceAllUnlocked(definition))} near a player every dungeon is open to`
        : "Of the rifts that open in the overworld",
    },
  ];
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
    ...buildDungeonRiftWikiStats(definition),
  ];
}
