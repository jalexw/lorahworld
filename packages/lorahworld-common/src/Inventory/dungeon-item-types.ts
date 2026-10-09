// dungeon-item-types.ts
//
// The items of the dungeons' blocks: one per block a dungeon is built of —
// each dungeon's walls (dungeon wall, barrow stone, webbed rock, forge
// basalt, demonstone) and the Demon King's Castle's furnishings (the
// drawbridge's planks and railing, the royal carpet, the demon banner and
// throne, the demonstone battlement and stairs) — each a building block
// that places its block on the grid and drops back when broken (see
// block-drops.ts). Nothing breaks them inside a dungeon, whose world
// disallows building; anywhere building is allowed they are ordinary
// blocks. The rift and the rift stone round it are the world's doing and
// have no item. Their icons are rendered from the blocks' own recipes by
// the client's `scripts/render-item-icons.ts`.

import type { BlockType } from "@/Blocks/BlockType";
import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import type { ItemTypeId } from "./ItemTypeId";
import { BULK_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

export const DUNGEON_ITEM_TYPE_IDS = [
  "dungeon_wall",
  "barrow_stone",
  "webbed_rock",
  "forge_basalt",
  "demonstone",
  "demonstone_battlement",
  "demonstone_stairs",
  "drawbridge_planks",
  "drawbridge_railing",
  "royal_carpet",
  "demon_banner",
  "demon_throne",
] as const satisfies readonly ItemTypeId[];

export type DungeonItemTypeId = (typeof DUNGEON_ITEM_TYPE_IDS)[number];

function dungeonItem(
  item_type_id: DungeonItemTypeId,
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

export const DUNGEON_ITEM_TYPES: Record<DungeonItemTypeId, ItemTypeDefinition> = {
  dungeon_wall: dungeonItem(
    "dungeon_wall",
    "DUNGEON_WALL",
    "Dungeon Wall",
    "A block of the soot-black masonry the old crypts are walled in. Build a dungeon of your own.",
  ),
  barrow_stone: dungeonItem(
    "barrow_stone",
    "BARROW_WALL",
    "Barrow Stone",
    "Mossy fieldstone from a barrow's halls, roots and all.",
  ),
  webbed_rock: dungeonItem(
    "webbed_rock",
    "WEBBED_WALL",
    "Webbed Rock",
    "Cave rock shrouded in cobweb from a spider warren. Nothing living comes with it — probably.",
  ),
  forge_basalt: dungeonItem(
    "forge_basalt",
    "FORGE_WALL",
    "Forge Basalt",
    "Black basalt from the Golem Forge, its seams still glowing.",
  ),
  demonstone: dungeonItem(
    "demonstone",
    "CASTLE_WALL",
    "Demonstone",
    "Blood-dark masonry with crimson mortar that never stops glowing — the stuff of the Demon King's walls.",
  ),
  demonstone_battlement: dungeonItem(
    "demonstone_battlement",
    "CASTLE_BATTLEMENT",
    "Demonstone Battlement",
    "A merlon-crowned course of demonstone, for parapets as grim as the Demon King's.",
  ),
  demonstone_stairs: dungeonItem(
    "demonstone_stairs",
    "CASTLE_STAIRS",
    "Demonstone Stairs",
    "A step of demonstone. Places with its low tread towards you, so a row of them climbs away from where you stand.",
  ),
  drawbridge_planks: dungeonItem(
    "drawbridge_planks",
    "DRAWBRIDGE",
    "Drawbridge Planks",
    "Iron-banded planks of black oak. Lay them across a moat — or anywhere a floor is wanted.",
  ),
  drawbridge_railing: dungeonItem(
    "drawbridge_railing",
    "DRAWBRIDGE_RAILING",
    "Drawbridge Railing",
    "Black oak posts and rails capped in iron. Places running across your view, to edge a bridge or a walk.",
  ),
  royal_carpet: dungeonItem(
    "royal_carpet",
    "ROYAL_CARPET",
    "Royal Carpet",
    "Crimson velvet edged in gold thread. Roll it out before a throne — yours, perhaps.",
  ),
  demon_banner: dungeonItem(
    "demon_banner",
    "DEMON_BANNER",
    "Demon Banner",
    "The Demon King's horned sigil on black cloth, hung from an iron standard taller than a man.",
  ),
  demon_throne: dungeonItem(
    "demon_throne",
    "DEMON_THRONE",
    "Demon Throne",
    "A towering throne of horned black stone, crimson-cushioned. Fit for a king, whoever sits in it now.",
  ),
};
