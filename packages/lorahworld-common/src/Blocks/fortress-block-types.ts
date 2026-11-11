// fortress-block-types.ts
//
// What gives an old castle its character, grouped like the flowers. The
// weathered and worked masonry: stone bricks furred with moss in their
// joints, stone bricks split by frost and siege, a pale carved course
// (chiseled stone bricks — the band round a tower, the frame of a gate) and
// the arrow slit, stone bricks pierced by a narrow loophole (all solid
// stone cubes, like the stone bricks of `masonry-block-types.ts`). The
// fittings: the iron portcullis (shape `portcullis`, solid as its whole
// cell like a window — an iron grating, spiked at its foot, that bars a
// gate you can see through). The furnishings, non-solid: the heraldic
// banner (`wall_banner`) hung flat against a wall, a suit of armour on its
// stand (`armor_stand`, drawn man-high) and a rack of weapons
// (`weapon_rack`). And what grows over a ruin: ivy (`ivy`) lying flat
// against the wall it climbs and cobwebs (a `cross` sprite) in its corners.
//
// The overworld's abandoned castles are dressed with every one of them
// (see `@/Structures/castle`), and each drops itself, so a ruin can be
// quarried for a castle of your own. The banner, the ivy, the armour and
// the rack are orientable: placed with their front towards whoever set them
// down — so a banner or ivy set against a wall hangs with its back to it.
// Their items live in `../Inventory/fortress-item-types.ts` and their
// recipes in `../Crafting/recipes/fortress-recipes.ts`.

import type { BlockType, IBlockTypeDefinition } from "./BlockType";
import { COTTAGE_DECORATION_HARDNESS } from "./cottage-block-types";
import { MASONRY_HARDNESS, SHAPED_MASONRY_HARDNESS } from "./masonry-block-types";
import { FURNITURE_HARDNESS } from "./village-block-types";

export const FORTRESS_BLOCK_TYPES = [
  "MOSSY_STONE_BRICKS",
  "CRACKED_STONE_BRICKS",
  "CHISELED_STONE_BRICKS",
  "ARROW_SLIT",
  "IRON_PORTCULLIS",
  "HERALDIC_BANNER",
  "SUIT_OF_ARMOR",
  "WEAPON_RACK",
  "IVY",
  "COBWEB",
] as const satisfies readonly BlockType[];

export type FortressBlockType = (typeof FORTRESS_BLOCK_TYPES)[number];

export function isFortressBlockType(value: unknown): value is FortressBlockType {
  return typeof value === "string" && (FORTRESS_BLOCK_TYPES as readonly string[]).includes(value);
}

/** Wrought iron bars take a while to wrench out of their grooves, even with a pick. */
export const PORTCULLIS_HARDNESS = 4 as const satisfies number;
/** A harness of iron plate on its wooden stand. */
export const SUIT_OF_ARMOR_HARDNESS = 1.5 as const satisfies number;

/**
 * The suit of armour is authored to fit its cell and drawn this much
 * larger: a knight's harness stands as tall as a knight.
 */
export const SUIT_OF_ARMOR_DISPLAY_SCALE = 1.7 as const satisfies number;

export const FORTRESS_BLOCK_TYPE_DEFINITIONS: Record<FortressBlockType, IBlockTypeDefinition> = {
  MOSSY_STONE_BRICKS: {
    block_type: "MOSSY_STONE_BRICKS",
    display_name: "Mossy Stone Bricks",
    description:
      "Stone bricks that have stood a century in the damp, moss filling their joints and furring their tops — the lower courses of every old castle wall.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: MASONRY_HARDNESS,
  },
  CRACKED_STONE_BRICKS: {
    block_type: "CRACKED_STONE_BRICKS",
    display_name: "Cracked Stone Bricks",
    description:
      "Stone bricks split by frost and siege, their corners chipped away. They still hold a wall up, but come apart sooner than whole ones.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: SHAPED_MASONRY_HARDNESS,
  },
  CHISELED_STONE_BRICKS: {
    block_type: "CHISELED_STONE_BRICKS",
    display_name: "Chiseled Stone Bricks",
    description:
      "A block of pale dressed stone carved with a rosette in a square frame — the band a mason runs round a tower, and the frame round a castle's gate.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: MASONRY_HARDNESS,
  },
  ARROW_SLIT: {
    block_type: "ARROW_SLIT",
    display_name: "Arrow Slit",
    description:
      "Stone bricks pierced by a narrow cross-shaped loophole: wide enough to loose an arrow out of, far too narrow to climb through. Set them in a tower's walls.",
    shape: "cube",
    solid: true,
    material: "stone",
    hardness: SHAPED_MASONRY_HARDNESS,
  },
  IRON_PORTCULLIS: {
    block_type: "IRON_PORTCULLIS",
    display_name: "Iron Portcullis",
    description:
      "A grating of wrought iron bars, spiked at its foot, that drops across a castle's gate. It bars the way as surely as a wall — but you can see through it. In the old castles it hangs raised in the gateway, rusted fast.",
    shape: "portcullis",
    solid: true,
    material: "stone",
    hardness: PORTCULLIS_HARDNESS,
    orientable: true,
  },
  HERALDIC_BANNER: {
    block_type: "HERALDIC_BANNER",
    display_name: "Heraldic Banner",
    description:
      "A long banner of faded azure hung from an iron rod, a golden lion on it and its hem gone ragged — the arms of whoever held the castle once. Hang it on a wall: it hangs with its back to the wall you set it against.",
    shape: "wall_banner",
    solid: false,
    material: "foliage",
    hardness: COTTAGE_DECORATION_HARDNESS,
    orientable: true,
  },
  SUIT_OF_ARMOR: {
    block_type: "SUIT_OF_ARMOR",
    display_name: "Suit of Armour",
    description:
      "A knight's harness of iron plate — helm, pauldrons, breastplate and greaves — on a wooden stand, standing guard where its owner left it. Faces whoever sets it down.",
    shape: "armor_stand",
    solid: false,
    material: "stone",
    hardness: SUIT_OF_ARMOR_HARDNESS,
    orientable: true,
    display_scale: SUIT_OF_ARMOR_DISPLAY_SCALE,
  },
  WEAPON_RACK: {
    block_type: "WEAPON_RACK",
    display_name: "Weapon Rack",
    description:
      "An oak rack for a garrison's arms, a spear, a sword and an axe still standing in it. Set it against a wall: it faces whoever sets it down.",
    shape: "weapon_rack",
    solid: false,
    material: "wood",
    hardness: FURNITURE_HARDNESS,
    orientable: true,
  },
  IVY: {
    block_type: "IVY",
    display_name: "Ivy",
    description:
      "Dark, glossy ivy climbing an old wall, its stems clinging to the stone. Found growing over the abandoned castles; set it against a wall of your own and it lies flat on it.",
    shape: "ivy",
    solid: false,
    material: "foliage",
    hardness: 0,
    orientable: true,
  },
  COBWEB: {
    block_type: "COBWEB",
    display_name: "Cobweb",
    description:
      "Grey silk strung across a forgotten corner. Nobody has swept here in a long time.",
    shape: "cross",
    solid: false,
    material: "foliage",
    hardness: 0,
  },
};
