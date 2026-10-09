// dungeon-block-types.ts
//
// The dungeon blocks, grouped like the flowers: the walls the dungeon
// worlds are built of (each dungeon names its own — the Old Crypt's and
// the Catacombs' soot-black masonry, a barrow's mossy fieldstone, the
// spider warrens' cobwebbed rock, the Golem Forge's glowing basalt, the
// Demon King's Castle's demonstone), the castle's furnishings
// (castle-block-types.ts), the rune-cut stone a dungeon rift's arch is
// built of, and the rift itself —
// a portal into a dungeon (and, once a dungeon is cleared, back out of
// it). The walls and the furnishings are ordinary blocks with items of
// their own (`Inventory/dungeon-item-types.ts`): what keeps a dungeon's
// walls standing is its world, which disallows building (the `building`
// world setting) — anywhere building is allowed they break and place like
// any stone. The rift and its rift stone are `unbreakable` wherever they
// stand: a rift is the world's doing, not a player's (see `@/Dungeons`),
// so neither has an item.

import type { IBlockTypeDefinition } from "./BlockType";
import { CASTLE_BLOCK_TYPES, CASTLE_BLOCK_TYPE_DEFINITIONS } from "./castle-block-types";

/** The blocks a dungeon's walls can be built of (`wall_block_type`). */
export const DUNGEON_WALL_BLOCK_TYPES = [
  "DUNGEON_WALL",
  "BARROW_WALL",
  "WEBBED_WALL",
  "FORGE_WALL",
  "CASTLE_WALL",
] as const satisfies readonly string[];

export type DungeonWallBlockType = (typeof DUNGEON_WALL_BLOCK_TYPES)[number];

export const DUNGEON_BLOCK_TYPES = [
  ...DUNGEON_WALL_BLOCK_TYPES,
  ...CASTLE_BLOCK_TYPES,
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
  ...CASTLE_BLOCK_TYPE_DEFINITIONS,
  DUNGEON_WALL: {
    block_type: "DUNGEON_WALL",
    display_name: "Dungeon Wall",
    description:
      "Ancient, soot-black masonry walling the halls of a dungeon. Inside one no pick chips it — the only way through a dungeon is through its monsters — but carried out, it builds like any stone.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: 3,
  },
  BARROW_WALL: {
    block_type: "BARROW_WALL",
    display_name: "Barrow Stone",
    description:
      "Rough fieldstone piled up by hands long dead to wall a barrow's burial halls, furred with moss and threaded with roots.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: 3,
  },
  WEBBED_WALL: {
    block_type: "WEBBED_WALL",
    display_name: "Webbed Rock",
    description:
      "Raw cave rock shrouded in years of cobweb, walling the tunnels of a spider warren. Under the silk it is as hard as any dungeon wall.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: 3,
  },
  FORGE_WALL: {
    block_type: "FORGE_WALL",
    display_name: "Forge Basalt",
    description:
      "Black basalt walling the halls of the Golem Forge, its seams still glowing with the heat of fires that went out an age ago.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: 3,
  },
  CASTLE_WALL: {
    block_type: "CASTLE_WALL",
    display_name: "Demonstone",
    description:
      "Blood-dark masonry quarried from the deep places, laid in courses with crimson mortar that never quite stops glowing. The Demon King's Castle is built of it, and nothing has ever breached it there.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: 3,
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
