// dungeon-world-id.ts
//
// The id a fresh dungeon world gets when its rift opens: a fixed prefix and
// a random suffix, short enough for a world id and made only of the
// characters world ids created from the admin page use.

import { MAX_WORLD_ID_LENGTH, type WorldId } from "@/WorldDefinition";

export const DUNGEON_WORLD_ID_PREFIX = "dungeon-" as const satisfies string;

const DUNGEON_WORLD_ID_SUFFIX_LENGTH = 12 as const satisfies number;
const DUNGEON_WORLD_ID_ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";

/** A new dungeon world id; `roll` (in [0, 1)) is injectable for tests. */
export function createDungeonWorldId(roll: () => number = Math.random): WorldId {
  let suffix = "";
  for (let i = 0; i < DUNGEON_WORLD_ID_SUFFIX_LENGTH; i++) {
    suffix +=
      DUNGEON_WORLD_ID_ALPHABET[Math.floor(roll() * DUNGEON_WORLD_ID_ALPHABET.length)] ??
      DUNGEON_WORLD_ID_ALPHABET[0];
  }
  const id: string = `${DUNGEON_WORLD_ID_PREFIX}${suffix}`;
  if (id.length > MAX_WORLD_ID_LENGTH) {
    throw new Error("Dungeon world ids must fit a world id");
  }
  return id;
}
