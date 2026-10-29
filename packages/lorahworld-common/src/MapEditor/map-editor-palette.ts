// map-editor-palette.ts
//
// The blocks the map editor's palette offers: every block type there is,
// whether or not it has an item to place it by — but the world's own
// unbreakable blocks (a dungeon rift and its arch), which only the world
// puts up and takes down. A portal still needs somewhere to lead (`/portal`).

import { BLOCK_TYPES, isBlockTypeUnbreakable, type BlockType } from "@/Blocks/BlockType";

/** Whether the map editor may place (and break) blocks of a type. */
export function isMapEditorPlaceableBlockType(block_type: BlockType): boolean {
  return !isBlockTypeUnbreakable(block_type);
}

/** The palette, in the registry's order. */
export const MAP_EDITOR_PALETTE_BLOCK_TYPES: readonly BlockType[] =
  BLOCK_TYPES.filter(isMapEditorPlaceableBlockType);
