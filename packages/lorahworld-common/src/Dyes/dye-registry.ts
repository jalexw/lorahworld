// dye-registry.ts
//
// The dyes, keyed by id: ten colours for cloth. The bright ones are ground
// from flowers (red from roses and poppies, yellow from dandelions and
// sunflowers, blue from bluebells and cornflowers, purple from lavender
// and orchids, white from daisies, lilies and edelweiss), green from
// ferns, brown from mushrooms and black from nightshade; orange and pink
// are mixed (red with yellow, red with white). The recipes are
// `@/Crafting/recipes/dye-recipes.ts`.

import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { IDyeDefinition } from "./DyeDefinition";
import { dyeIds, type DyeId } from "./DyeId";

function dye(dye_id: DyeId, display_name: string, description: string, color: string): IDyeDefinition {
  return {
    dye_id,
    item_type_id: `${dye_id}_dye` as ItemTypeId,
    display_name,
    description,
    color,
  };
}

export const DYES: Record<DyeId, IDyeDefinition> = {
  red: dye("red", "Red Dye", "A pouch of crimson powder ground from roses, poppies and red tulips.", "#b3302c"),
  orange: dye("orange", "Orange Dye", "Red and yellow dye mixed to the colour of a marigold.", "#d9772b"),
  yellow: dye("yellow", "Yellow Dye", "A pouch of sunny powder ground from dandelions and sunflowers.", "#e3bd34"),
  green: dye("green", "Green Dye", "A pouch of leafy powder ground from fern fronds.", "#4f8a3a"),
  blue: dye("blue", "Blue Dye", "A pouch of deep blue powder ground from bluebells and cornflowers.", "#3558a8"),
  purple: dye("purple", "Purple Dye", "A pouch of violet powder ground from lavender and orchids.", "#7a4aa8"),
  pink: dye("pink", "Pink Dye", "Red and white dye mixed to the pink of a rose petal.", "#e58fb0"),
  white: dye("white", "White Dye", "A pouch of pale powder ground from daisies, lilies and edelweiss — it bleaches cloth to cream.", "#f0ebde"),
  brown: dye("brown", "Brown Dye", "A pouch of earthy powder ground from mushroom caps.", "#7a5233"),
  black: dye("black", "Black Dye", "A pouch of inky powder ground from nightshade berries. Handle with care.", "#2b2830"),
};

export function getDyeDefinition(dye_id: DyeId): IDyeDefinition {
  const definition = DYES[dye_id];
  if (!definition) {
    throw new Error(`Unknown dye: '${String(dye_id)}'`);
  }
  return definition;
}

/** Every dye, in registry order. */
export function listDyeDefinitions(): readonly IDyeDefinition[] {
  return dyeIds.map((dye_id) => DYES[dye_id]);
}

/** The dye an item is, or null for anything that is not a dye. */
export function findDyeForItemType(item_type_id: ItemTypeId): IDyeDefinition | null {
  for (const dye_id of dyeIds) {
    if (DYES[dye_id].item_type_id === item_type_id) {
      return DYES[dye_id];
    }
  }
  return null;
}
