// potion-palettes.ts
//
// How the glass flask and each potion look in hand: their colours taken
// from their hotbar icon's palette (`game/world/textures/potion-sprites.ts`)
// — the glass and its edge, the cork, and a potion's liquid and the light
// colour it glows with — so the flask in hand is the flask in the hotbar.

import { POTION_ITEM_TYPE_IDS, type PotionItemTypeId } from "@lorahworld/common/Inventory";
import { findPotionForItemType } from "@lorahworld/common/Potions";
import {
  FLASK_SPRITE_PALETTE,
  potionSpritePalette,
} from "@/game/world/textures/potion-sprites";
import { paletteHex } from "./palette-color";

/** The items drawn as a flask: the empty glass flask and every potion. */
export type FlaskItemTypeId = "glass_flask" | PotionItemTypeId;

export const FLASK_ITEM_TYPE_IDS: readonly FlaskItemTypeId[] = ["glass_flask", ...POTION_ITEM_TYPE_IDS];

/** How brightly a potion's liquid glows in its own light colour. */
export const POTION_LIQUID_GLOW = 0.35 as const satisfies number;

export interface IFlaskModelLook {
  readonly glass: string;
  readonly glass_edge: string;
  readonly cork: string;
  readonly cork_shade: string;
  /** The liquid inside, or null for the empty flask. */
  readonly liquid: { readonly color: string; readonly glow: string; readonly shade: string } | null;
}

/** A flask's model look, from its icon palette. */
export function buildFlaskModelLook(item_type_id: FlaskItemTypeId): IFlaskModelLook {
  const potion = findPotionForItemType(item_type_id);
  const palette = potion ? potionSpritePalette(potion.colors) : FLASK_SPRITE_PALETTE;
  return {
    glass: paletteHex(palette, "e"),
    glass_edge: paletteHex(palette, "o"),
    cork: paletteHex(palette, "k"),
    cork_shade: paletteHex(palette, "K"),
    liquid: potion
      ? {
          color: paletteHex(palette, "M"),
          glow: paletteHex(palette, "L"),
          shade: paletteHex(palette, "D"),
        }
      : null,
  };
}

/** Every flask's model look, by item type id. */
export const FLASK_MODEL_LOOKS: Readonly<Record<FlaskItemTypeId, IFlaskModelLook>> =
  Object.fromEntries(
    FLASK_ITEM_TYPE_IDS.map((item_type_id) => [item_type_id, buildFlaskModelLook(item_type_id)]),
  ) as Record<FlaskItemTypeId, IFlaskModelLook>;
