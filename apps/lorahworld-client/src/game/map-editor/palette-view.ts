// palette-view.ts
//
// The map editor's block palette as its panel shows it: every block the
// map editor may place (`MAP_EDITOR_PALETTE_BLOCK_TYPES`), grouped by its
// material — earth, stone, wood, plants — in the registry's order, each
// with its name and the icon of the item that places it (a block with no
// item of its own, like turf, shows its colour instead). Pure.

import {
  BLOCK_MATERIALS,
  getBlockTypeDefinition,
  type BlockMaterial,
  type BlockType,
} from "@lorahworld/common/Blocks";
import { MAP_EDITOR_PALETTE_BLOCK_TYPES } from "@lorahworld/common/MapEditor";
import { listItemTypeDefinitions } from "@lorahworld/common/Inventory";
import { BLOCK_TYPE_COLORS } from "@/game/world/blocks/block-colors";

export interface IPaletteBlockView {
  block_type: BlockType;
  display_name: string;
  /** The icon of the item that places it, or null when none does. */
  icon_path: string | null;
  /** A swatch for a block with no icon. */
  color: string;
}

export interface IPaletteGroupView {
  material: BlockMaterial;
  label: string;
  blocks: IPaletteBlockView[];
}

const MATERIAL_LABELS: Record<BlockMaterial, string> = {
  earth: "Earth",
  stone: "Stone",
  wood: "Wood",
  foliage: "Plants",
};

/** The icon of the item that places each block type. */
function blockIconPaths(): Map<BlockType, string> {
  const icons = new Map<BlockType, string>();
  for (const item of listItemTypeDefinitions()) {
    const action = item.use_action;
    if (action?.kind === "place_block" && !icons.has(action.block_type)) {
      icons.set(action.block_type, item.icon_path);
    }
  }
  return icons;
}

export function buildPaletteGroups(
  block_types: readonly BlockType[] = MAP_EDITOR_PALETTE_BLOCK_TYPES,
): IPaletteGroupView[] {
  const icons = blockIconPaths();
  return BLOCK_MATERIALS.map((material) => ({
    material,
    label: MATERIAL_LABELS[material],
    blocks: block_types
      .filter((block_type) => getBlockTypeDefinition(block_type).material === material)
      .map((block_type) => ({
        block_type,
        display_name: getBlockTypeDefinition(block_type).display_name,
        icon_path: icons.get(block_type) ?? null,
        color: BLOCK_TYPE_COLORS[block_type],
      })),
  })).filter((group) => group.blocks.length > 0);
}

/** Whether a block matches a palette search (by name or id, any case). */
export function paletteBlockMatches(block: IPaletteBlockView, query: string): boolean {
  const needle: string = query.trim().toLowerCase();
  return (
    needle.length === 0 ||
    block.display_name.toLowerCase().includes(needle) ||
    block.block_type.toLowerCase().replaceAll("_", " ").includes(needle)
  );
}
