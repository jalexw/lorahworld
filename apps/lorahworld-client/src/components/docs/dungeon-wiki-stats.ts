import {
  getMobTypeDefinition,
  type MobTypeId,
} from "@lorahworld/common/Combat";
import {
  listDungeonTypeDefinitions,
  parseDungeonMap,
  type DungeonTypeId,
  type IDungeonTypeDefinition,
} from "@lorahworld/common/Dungeons";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import type { WikiStat } from "./wiki-stat-list";
import { formatPercent } from "./stat-formatting";

export function dungeonWikiAnchorId(dungeon_type_id: DungeonTypeId): string {
  return `dungeon-${dungeon_type_id.replaceAll("_", "-")}`;
}

/** One kind of monster a dungeon holds: how many (a fixed map) or how likely (a rolled one). */
export interface IDungeonMonsterEntry {
  mob_type_id: MobTypeId;
  /** A hand-drawn map's exact count; null for a rolled dungeon's roster. */
  count: number | null;
  /** A rolled dungeon's share of each room's monsters; null for a fixed map. */
  share: number | null;
  /** Whether it is the boss by the exit rift. */
  boss: boolean;
}

/** The monsters a dungeon holds, most numerous (or likely) first. */
export function listDungeonMonsters(
  definition: IDungeonTypeDefinition,
): IDungeonMonsterEntry[] {
  const spec = definition.layout;
  if (spec.kind === "fixed") {
    const counts = new Map<MobTypeId, number>();
    for (const { mob_type_id } of parseDungeonMap(spec).monsters) {
      counts.set(mob_type_id, (counts.get(mob_type_id) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([mob_type_id, count]) => ({ mob_type_id, count, share: null, boss: false }))
      .sort((a, b) => (b.count ?? 0) - (a.count ?? 0));
  }
  const total: number = spec.roster.reduce((sum, entry) => sum + entry.spawn_weight, 0);
  const roster: IDungeonMonsterEntry[] = [...spec.roster]
    .sort((a, b) => b.spawn_weight - a.spawn_weight)
    .map((entry) => ({
      mob_type_id: entry.mob_type_id,
      count: null,
      share: total > 0 ? entry.spawn_weight / total : 0,
      boss: false,
    }));
  return spec.boss
    ? [{ mob_type_id: spec.boss, count: 1, share: null, boss: true }, ...roster]
    : roster;
}

/** "3 Slimes" / "Slime (42%)" / "Evil Wizard (boss)": a monster badge's text. */
export function describeDungeonMonster(entry: IDungeonMonsterEntry): string {
  const name: string = getMobTypeDefinition(entry.mob_type_id).display_name;
  if (entry.boss) {
    return `${name} (boss)`;
  }
  if (entry.count !== null) {
    return `${entry.count}× ${name}`;
  }
  return `${name} (${formatPercent(entry.share ?? 0)})`;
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
  const spec = definition.layout;
  const layoutStats: WikiStat[] =
    spec.kind === "fixed"
      ? (() => {
          const layout = parseDungeonMap(spec);
          return [
            {
              label: "Layout",
              value: "Hand-drawn",
              hint: "The same halls in every dungeon of its kind",
            },
            { label: "Size", value: `${layout.width} × ${layout.depth} blocks` },
            {
              label: "Monsters",
              value: String(layout.monsters.length),
              hint: "Every one must fall before the rift out opens",
            },
          ];
        })()
      : [
          {
            label: "Layout",
            value: "Rolled",
            hint: "A fresh maze of chambers and corridors behind every rift",
          },
          { label: "Size", value: `${spec.width} × ${spec.depth} blocks` },
          {
            label: "Chambers",
            value: `${spec.room_count[0]}–${spec.room_count[1]}, ${spec.room_size[0]}–${spec.room_size[1]} blocks across`,
            hint: `Joined by corridors ${spec.corridor_width} blocks wide; you arrive in one, the deepest holds the way out`,
          },
          {
            label: "Monsters per chamber",
            value: `${spec.monsters_per_room[0]}–${spec.monsters_per_room[1]}`,
            hint: "Every chamber but the one you arrive in",
          },
        ];
  return [
    ...layoutStats,
    {
      label: "Walls",
      value: `${getBlockTypeDefinition(definition.wall_block_type).display_name}, ${definition.wall_height} blocks high`,
      hint: "Dungeon walls cannot be broken",
    },
    {
      label: "Rifts leading here",
      value: formatPercent(dungeonRiftShare(definition)),
      hint: "Of the rifts that open in the overworld",
    },
  ];
}
