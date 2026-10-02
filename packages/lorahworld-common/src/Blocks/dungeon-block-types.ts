// dungeon-block-types.ts
//
// The dungeon blocks, grouped like the flowers: the brick the dungeon
// worlds are walled with, the rune-cut stone a dungeon rift's arch is
// built of, and the rift itself — a portal into a dungeon (and, once a
// dungeon is cleared, back out of it). All three are `unbreakable`: a
// dungeon's walls are what makes it a dungeon, and a rift is the world's
// doing, not a player's (see `@/Dungeons`). None of them has an item:
// nobody can mine one, so nobody can carry one away.

import type { IBlockTypeDefinition } from "./BlockType";

export const DUNGEON_BLOCK_TYPES = [
  "DUNGEON_WALL",
  "DUNGEON_GATE",
  "DUNGEON_PORTAL",
] as const satisfies readonly string[];

export type DungeonBlockType = (typeof DUNGEON_BLOCK_TYPES)[number];

export function isDungeonBlockType(value: unknown): value is DungeonBlockType {
  return (
    typeof value === "string" &&
    (DUNGEON_BLOCK_TYPES as readonly string[]).includes(value)
  );
}

export const DUNGEON_BLOCK_TYPE_DEFINITIONS: Record<
  DungeonBlockType,
  IBlockTypeDefinition
> = {
  DUNGEON_WALL: {
    block_type: "DUNGEON_WALL",
    display_name: "Dungeon Wall",
    description:
      "Ancient, soot-black masonry walling the halls of a dungeon. No pick has ever chipped it — the only way through a dungeon is through its monsters.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: 3,
    unbreakable: true,
  },
  DUNGEON_GATE: {
    block_type: "DUNGEON_GATE",
    display_name: "Rift Stone",
    description:
      "Rune-cut stone that rises out of the ground around a dungeon rift, its carvings glowing a sullen red. It vanishes when the rift closes, and nothing breaks it before then.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: 3,
    unbreakable: true,
  },
  // Non-solid like the PORTAL block: whoever steps into its cell is carried
  // through (see GameState/simulation/detect-portal-contacts.ts).
  DUNGEON_PORTAL: {
    block_type: "DUNGEON_PORTAL",
    display_name: "Dungeon Rift",
    description:
      "A churning crimson tear in the world, framed in rift stone. Step through to enter the dungeon beyond — or, once a dungeon is cleared, to leave it. Rifts close by themselves after a while.",
    shape: "cube",
    solid: false,
    material: "stone",
    hardness: 1.5,
    unbreakable: true,
  },
};
