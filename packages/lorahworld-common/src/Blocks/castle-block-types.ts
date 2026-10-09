// castle-block-types.ts
//
// The Demon King's Castle's furnishings, grouped like the flowers: the
// planks of the drawbridge across its moat, the crimson carpet running up
// its throne room, the war banners standing along it and the throne at its
// head, and the demonstone shaped for its ramparts — the battlements along
// the parapets and the stairs up to the wall walk, and the railing along the
// drawbridge that keeps anyone crossing it out of the moat (the castle's walls are a
// dungeon wall, CASTLE_WALL, in dungeon-block-types.ts). Like the dungeon
// walls they are ordinary blocks with items of their own — the castle's
// world disallows building, which is what keeps them in place there. The
// drawbridge, its railing, the battlements and the stairs are solid; the rest are furniture you walk through, which keeps
// the throne room's floor clear for the monsters that guard it.

import type { IBlockTypeDefinition } from "./BlockType";

/**
 * The banner and the throne are authored to fit their cell and drawn this
 * much larger — standards taller than a man, and a throne fit for a king
 * half again a man's height — spilling into the cells round them, which
 * the castle keeps clear.
 */
export const DEMON_BANNER_DISPLAY_SCALE = 2 as const satisfies number;
export const DEMON_THRONE_DISPLAY_SCALE = 2.4 as const satisfies number;

export const CASTLE_BLOCK_TYPES = [
  "DRAWBRIDGE",
  "ROYAL_CARPET",
  "DEMON_BANNER",
  "DEMON_THRONE",
  "CASTLE_BATTLEMENT",
  "CASTLE_STAIRS",
  "DRAWBRIDGE_RAILING",
] as const satisfies readonly string[];

export type CastleBlockType = (typeof CASTLE_BLOCK_TYPES)[number];

export function isCastleBlockType(value: unknown): value is CastleBlockType {
  return (
    typeof value === "string" &&
    (CASTLE_BLOCK_TYPES as readonly string[]).includes(value)
  );
}

export const CASTLE_BLOCK_TYPE_DEFINITIONS: Record<CastleBlockType, IBlockTypeDefinition> = {
  DRAWBRIDGE: {
    block_type: "DRAWBRIDGE",
    display_name: "Drawbridge Planks",
    description:
      "Iron-banded planks of black oak, lowered across a castle's moat on chains as thick as an arm. They have borne armies.",
    shape: "cube",
    solid: true,
    material: "wood",
    hardness: 3,
  },
  ROYAL_CARPET: {
    block_type: "ROYAL_CARPET",
    display_name: "Royal Carpet",
    description:
      "A runner of crimson velvet edged in gold thread, laid from a throne room's doors to the foot of the throne.",
    shape: "carpet",
    solid: false,
    material: "foliage",
    hardness: 0,
  },
  DEMON_BANNER: {
    block_type: "DEMON_BANNER",
    display_name: "Demon Banner",
    description:
      "A war banner of black cloth bearing the Demon King's horned sigil in crimson, hung from an iron standard.",
    shape: "banner",
    solid: false,
    material: "wood",
    hardness: 1,
    display_scale: DEMON_BANNER_DISPLAY_SCALE,
  },
  DEMON_THRONE: {
    block_type: "DEMON_THRONE",
    display_name: "Demon Throne",
    description:
      "A towering throne of black stone, horned and crimson-cushioned, from which the Demon King rules.",
    shape: "throne",
    solid: false,
    material: "stone",
    hardness: 3,
    display_scale: DEMON_THRONE_DISPLAY_SCALE,
  },
  CASTLE_BATTLEMENT: {
    block_type: "CASTLE_BATTLEMENT",
    display_name: "Demonstone Battlement",
    description:
      "A course of demonstone crowned with merlons, its crimson mortar aglow — the Demon King's parapets, too high to climb.",
    shape: "battlement",
    solid: true,
    material: "stone",
    hardness: 3,
  },
  CASTLE_STAIRS: {
    block_type: "CASTLE_STAIRS",
    display_name: "Demonstone Stairs",
    description:
      "A flight-step of demonstone, a low tread before a high one, climbing to the Demon King's wall walk.",
    shape: "stairs",
    solid: true,
    material: "stone",
    hardness: 3,
    orientable: true,
  },
  DRAWBRIDGE_RAILING: {
    block_type: "DRAWBRIDGE_RAILING",
    display_name: "Drawbridge Railing",
    description:
      "Posts and rails of the same black oak as the drawbridge, capped in iron, running along both its edges so nobody crossing it — fleeing or chasing — goes into the moat.",
    shape: "railing",
    solid: true,
    material: "wood",
    hardness: 3,
    orientable: true,
  },
};
