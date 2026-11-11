// fortress-item-types.ts
//
// The items that place the castle blocks (see
// `@/Blocks/fortress-block-types.ts`): mossy, cracked and chiseled stone
// bricks, the arrow slit, the iron portcullis, the heraldic banner, the
// suit of armour, the weapon rack, ivy and cobwebs. Every one is quarried
// from the overworld's abandoned castles; the masonry and the rack can also
// be made (`@/Crafting/recipes/fortress-recipes.ts`). Their
// icons are pixel-art recipes in the client's
// `game/world/textures/fortress-sprites.ts` (the cubes as their own faces,
// the rest hand-drawn), rendered by `scripts/render-item-icons.ts`.

import type { BlockType } from "@/Blocks/BlockType";
import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const FORTRESS_ITEM_TYPE_IDS = [
  "mossy_stone_bricks",
  "cracked_stone_bricks",
  "chiseled_stone_bricks",
  "arrow_slit",
  "iron_portcullis",
  "heraldic_banner",
  "suit_of_armor",
  "weapon_rack",
  "ivy",
  "cobweb",
] as const satisfies readonly ItemTypeId[];

export type FortressItemTypeId = (typeof FORTRESS_ITEM_TYPE_IDS)[number];

/** An item that sets down one block. */
function fortressItem(
  item_type_id: FortressItemTypeId,
  block_type: BlockType,
  display_name: string,
  description: string,
): ItemTypeDefinition {
  return {
    item_type_id,
    display_name,
    description,
    icon_path: `/items/${item_type_id}.png`,
    max_stack_size: BULK_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "place_block", block_type },
  };
}

export const FORTRESS_ITEM_TYPES: Record<FortressItemTypeId, ItemTypeDefinition> = {
  mossy_stone_bricks: fortressItem(
    "mossy_stone_bricks",
    "MOSSY_STONE_BRICKS",
    "Mossy Stone Bricks",
    "Stone bricks with moss in their joints. Lay them low in a wall and it looks a century old.",
  ),
  cracked_stone_bricks: fortressItem(
    "cracked_stone_bricks",
    "CRACKED_STONE_BRICKS",
    "Cracked Stone Bricks",
    "Stone bricks split by frost and siege. Patch them through a wall for a ruin that has seen war.",
  ),
  chiseled_stone_bricks: fortressItem(
    "chiseled_stone_bricks",
    "CHISELED_STONE_BRICKS",
    "Chiseled Stone Bricks",
    "Pale stone carved with a rosette. Run a band of them round a tower, or frame a gate.",
  ),
  arrow_slit: fortressItem(
    "arrow_slit",
    "ARROW_SLIT",
    "Arrow Slit",
    "Stone bricks pierced by a narrow loophole. Set a few up a tower's walls.",
  ),
  iron_portcullis: fortressItem(
    "iron_portcullis",
    "IRON_PORTCULLIS",
    "Iron Portcullis",
    "A spiked grating of iron bars. Set a row across a gateway and nobody passes — but everyone sees in.",
  ),
  heraldic_banner: fortressItem(
    "heraldic_banner",
    "HERALDIC_BANNER",
    "Heraldic Banner",
    "A faded azure banner with a golden lion on it. Hang it on a wall, high up, and the hall is a lord's.",
  ),
  suit_of_armor: fortressItem(
    "suit_of_armor",
    "SUIT_OF_ARMOR",
    "Suit of Armour",
    "A knight's harness of iron plate on a stand. Set a pair either side of a door to stand guard.",
  ),
  weapon_rack: fortressItem(
    "weapon_rack",
    "WEAPON_RACK",
    "Weapon Rack",
    "An oak rack with a spear, a sword and an axe in it. Stand it against a wall: an armoury's worth.",
  ),
  ivy: fortressItem(
    "ivy",
    "IVY",
    "Ivy",
    "Climbing ivy pulled from an old wall. Set it against a wall of your own and it lies flat on the stone.",
  ),
  cobweb: fortressItem(
    "cobweb",
    "COBWEB",
    "Cobweb",
    "Grey silk from a forgotten corner — for a corner of your own that nobody sweeps.",
  ),
};
