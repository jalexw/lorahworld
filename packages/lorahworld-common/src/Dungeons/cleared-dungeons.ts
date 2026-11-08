// cleared-dungeons.ts
//
// The dungeons a character has cleared: the types of every dungeon whose
// objective was met with them inside it (see `advance-dungeon.ts`), kept in
// registry order without repeats. Carried with the character between
// worlds and visits (`PersistedCharacterState.dungeons_cleared`), and read
// by the overworld's rifts — some dungeons only open to a player who has
// cleared the others (`dungeon-unlocks.ts`). Import-light, so the
// persisted state's schema can use it.

import type { z as zod } from "zod";
import { dungeonTypeIds, isDungeonTypeId, type DungeonTypeId } from "./DungeonType";

/** The known dungeon types among some saved ids, in registry order, once each. */
export function normalizeClearedDungeons(ids: readonly unknown[]): DungeonTypeId[] {
  const known = new Set(ids.filter(isDungeonTypeId));
  return dungeonTypeIds.filter((id) => known.has(id));
}

/**
 * A list of cleared dungeon types. A saved id the registry no longer knows
 * is dropped rather than failing the character's whole saved state.
 */
export function createClearedDungeonsSchema(z: typeof zod) {
  return z.preprocess(
    (value: unknown): unknown => (Array.isArray(value) ? normalizeClearedDungeons(value) : value),
    z.array(z.enum(dungeonTypeIds)),
  );
}

/** A cleared list with one more dungeon in it (unchanged if it was there). */
export function withClearedDungeon(
  cleared: readonly DungeonTypeId[],
  dungeon_type_id: DungeonTypeId,
): DungeonTypeId[] {
  return normalizeClearedDungeons([...cleared, dungeon_type_id]);
}
