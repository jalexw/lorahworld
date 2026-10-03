// dungeon-monster-entries.ts
//
// The monsters a dungeon holds, as the wiki lists them: a hand-drawn map's
// exact counts, a rolled dungeon's share of each room's monsters, a
// castle's monsters by where they stand — and each dungeon's bosses on
// their own, first.

import { getMobTypeDefinition, type MobTypeId } from "@lorahworld/common/Combat";
import {
  parseDungeonMap,
  type ICastleDungeonLayoutSpec,
  type IDungeonTypeDefinition,
} from "@lorahworld/common/Dungeons";
import { formatPercent } from "./stat-formatting";

/** One kind of monster a dungeon holds: how many, how likely, or where. */
export interface IDungeonMonsterEntry {
  mob_type_id: MobTypeId;
  /** A hand-drawn map's exact count (or a boss's); null otherwise. */
  count: number | null;
  /** A rolled dungeon's share of each room's monsters; null otherwise. */
  share: number | null;
  /** Where in a castle it is posted ("the gates", "the throne room"); null otherwise. */
  places: string[] | null;
  /** Whether it is a boss (the monster by the exit rift). */
  boss: boolean;
}

function fixedMonsters(spec: Extract<IDungeonTypeDefinition["layout"], { kind: "fixed" }>): IDungeonMonsterEntry[] {
  const counts = new Map<string, IDungeonMonsterEntry>();
  for (const { mob_type_id, boss } of parseDungeonMap(spec).monsters) {
    const key = `${mob_type_id}:${boss}`;
    const entry = counts.get(key) ?? { mob_type_id, count: 0, share: null, places: null, boss };
    entry.count = (entry.count ?? 0) + 1;
    counts.set(key, entry);
  }
  return [...counts.values()].sort(
    (a, b) => Number(b.boss) - Number(a.boss) || (b.count ?? 0) - (a.count ?? 0),
  );
}

function castleMonsters(spec: ICastleDungeonLayoutSpec): IDungeonMonsterEntry[] {
  const entries = new Map<MobTypeId, IDungeonMonsterEntry>();
  const at = (mob_type_id: MobTypeId, place: string): void => {
    const entry = entries.get(mob_type_id) ?? { mob_type_id, count: null, share: null, places: [], boss: false };
    if (!entry.places!.includes(place)) entry.places!.push(place);
    entries.set(mob_type_id, entry);
  };
  at(spec.gate_guard, "the gates");
  for (const { mob_type_id } of spec.outer_ward_roster) at(mob_type_id, "outer courtyards");
  for (const { mob_type_id } of spec.inner_ward_roster) at(mob_type_id, "inner courtyard");
  for (const { mob_type_id } of spec.court_roster) at(mob_type_id, "the throne room");
  return [
    { mob_type_id: spec.boss, count: 1, share: null, places: null, boss: true },
    ...entries.values(),
  ];
}

/** The monsters a dungeon holds: bosses first, then the most numerous (or likely). */
export function listDungeonMonsters(definition: IDungeonTypeDefinition): IDungeonMonsterEntry[] {
  const spec = definition.layout;
  if (spec.kind === "fixed") {
    return fixedMonsters(spec);
  }
  if (spec.kind === "castle") {
    return castleMonsters(spec);
  }
  const total: number = spec.roster.reduce((sum, entry) => sum + entry.spawn_weight, 0);
  const roster: IDungeonMonsterEntry[] = [...spec.roster]
    .sort((a, b) => b.spawn_weight - a.spawn_weight)
    .map((entry) => ({
      mob_type_id: entry.mob_type_id,
      count: null,
      share: total > 0 ? entry.spawn_weight / total : 0,
      places: null,
      boss: false,
    }));
  return spec.boss
    ? [{ mob_type_id: spec.boss, count: 1, share: null, places: null, boss: true }, ...roster]
    : roster;
}

/** "3× Slime" / "Slime (42%)" / "Hellhound (the gates)" / "Evil Wizard (boss)": a monster badge's text. */
export function describeDungeonMonster(entry: IDungeonMonsterEntry): string {
  const name: string = getMobTypeDefinition(entry.mob_type_id).display_name;
  if (entry.boss) {
    return `${name} (boss)`;
  }
  if (entry.places !== null) {
    return `${name} (${entry.places.join(", ")})`;
  }
  if (entry.count !== null) {
    return `${entry.count}× ${name}`;
  }
  return `${name} (${formatPercent(entry.share ?? 0)})`;
}
