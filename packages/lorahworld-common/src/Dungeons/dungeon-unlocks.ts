// dungeon-unlocks.ts
//
// Which dungeons a random rift may lead to for a given player. Most open to
// anyone; a dungeon with a `portal_unlock` opens only to a player who has
// earned it — `all_others_cleared`: every other dungeon a random rift leads
// to (one with a positive `portal_weight` and no unlock of its own) is
// among the ones they have cleared (`cleared-dungeons.ts`). The overworld
// rolls a rift's dungeon among those open to the player it opens near.
// Pure.

import type { DungeonTypeId, IDungeonTypeDefinition } from "./DungeonType";
import { listDungeonTypeDefinitions } from "./dungeons/registry";
import { pickWeighted } from "@/Terrain/ChunkTerrainGenerator/seeded-random";

/** Every dungeon a random rift can lead to (a positive `portal_weight`). */
export function listRiftDungeonTypes(): IDungeonTypeDefinition[] {
  return listDungeonTypeDefinitions().filter((definition) => definition.portal_weight > 0);
}

/** The dungeons a player must have cleared before a random rift leads to this one (none for most). */
export function dungeonsToClearForRift(definition: IDungeonTypeDefinition): DungeonTypeId[] {
  switch (definition.portal_unlock) {
    case undefined:
      return [];
    case "all_others_cleared":
      return listRiftDungeonTypes()
        .filter((other) => other.dungeon_type_id !== definition.dungeon_type_id && !other.portal_unlock)
        .map((other) => other.dungeon_type_id);
  }
}

/** The dungeons still standing between a player and a rift to this one. */
export function dungeonsLeftToClearForRift(
  definition: IDungeonTypeDefinition,
  cleared: readonly DungeonTypeId[],
): DungeonTypeId[] {
  return dungeonsToClearForRift(definition).filter((id) => !cleared.includes(id));
}

/** Whether a random rift may lead a player who has cleared these dungeons here. */
export function isRiftDungeonUnlocked(
  definition: IDungeonTypeDefinition,
  cleared: readonly DungeonTypeId[],
): boolean {
  return dungeonsLeftToClearForRift(definition, cleared).length === 0;
}

/** The dungeons a random rift may lead to, opening near a player who has cleared these. */
export function listRiftDungeonTypesUnlockedFor(
  cleared: readonly DungeonTypeId[],
): IDungeonTypeDefinition[] {
  return listRiftDungeonTypes().filter((definition) => isRiftDungeonUnlocked(definition, cleared));
}

/** Roll a random rift's dungeon by the rift weights, among those open to the player. */
export function rollRiftDungeonType(
  cleared: readonly DungeonTypeId[],
  roll: number,
): IDungeonTypeDefinition {
  return pickWeighted(
    listRiftDungeonTypesUnlockedFor(cleared).map((entry) => ({ entry, weight: entry.portal_weight })),
    roll,
  ).entry;
}

/** "The Barrow and The Spider Warren". */
function nameDungeons(ids: readonly DungeonTypeId[]): string {
  const names: string[] = ids.map(
    (id) => listDungeonTypeDefinitions().find((definition) => definition.dungeon_type_id === id)!.display_name,
  );
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/**
 * What a player who has just cleared a dungeon is told of their road to
 * each dungeon that unlocks (the Demon King's Castle): how many of the
 * dungeons it asks for they have conquered and which are left — or that it
 * is open to them now. One line per locked dungeon; none when there is
 * nothing to unlock.
 */
export function describeRiftUnlockProgress(cleared: readonly DungeonTypeId[]): string[] {
  return listRiftDungeonTypes()
    .filter((definition) => definition.portal_unlock && !cleared.includes(definition.dungeon_type_id))
    .map((definition) => {
      const required: DungeonTypeId[] = dungeonsToClearForRift(definition);
      const left: DungeonTypeId[] = dungeonsLeftToClearForRift(definition, cleared);
      if (left.length === 0) {
        return `Every stronghold has fallen to you — the next rifts may open onto ${definition.display_name} itself.`;
      }
      return `Strongholds conquered: ${required.length - left.length} of ${required.length}. Conquer ${nameDungeons(left)} too, and a rift will open for you onto ${definition.display_name}.`;
    });
}
