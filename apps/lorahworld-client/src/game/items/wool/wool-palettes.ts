// wool-palettes.ts
//
// How the shepherd's kit and the dyes look in hand: their colours taken
// from their hotbar icons' palettes (`game/world/textures/wool-sprites.ts`)
// — the fleece's creams, the shears' stone and wood, a dye pouch's linen,
// cord and powder — so the item in hand is the one in the hotbar.

import { DYE_ITEM_TYPE_IDS, type DyeItemTypeId } from "@lorahworld/common/Inventory";
import { findDyeForItemType } from "@lorahworld/common/Dyes";
import {
  SHEARS_SPRITE_PALETTE,
  WOOL_SPRITE_PALETTE,
  dyePouchSpritePalette,
} from "@/game/world/textures/wool-sprites";
import { paletteHex } from "../palette-color";

export const WOOL_MODEL_LOOK = {
  light: paletteHex(WOOL_SPRITE_PALETTE, "h"),
  fleece: paletteHex(WOOL_SPRITE_PALETTE, "w"),
  shade: paletteHex(WOOL_SPRITE_PALETTE, "W"),
  deep: paletteHex(WOOL_SPRITE_PALETTE, "d"),
  strand: paletteHex(WOOL_SPRITE_PALETTE, "s"),
} as const;

export const SHEARS_MODEL_LOOK = {
  blade: paletteHex(SHEARS_SPRITE_PALETTE, "s"),
  edge: paletteHex(SHEARS_SPRITE_PALETTE, "S"),
  lashing: paletteHex(SHEARS_SPRITE_PALETTE, "k"),
  wood: paletteHex(SHEARS_SPRITE_PALETTE, "w"),
  wood_shade: paletteHex(SHEARS_SPRITE_PALETTE, "d"),
} as const;

export interface IDyePouchModelLook {
  readonly linen: string;
  readonly linen_shade: string;
  readonly cord: string;
  /** The powder heaped in its mouth: its colour, lit and shaded. */
  readonly powder: string;
  readonly powder_light: string;
  readonly powder_shade: string;
}

/** A dye pouch's model look, from its icon palette. */
export function buildDyePouchModelLook(item_type_id: DyeItemTypeId): IDyePouchModelLook {
  const dye = findDyeForItemType(item_type_id);
  if (!dye) {
    throw new Error(`Item type '${item_type_id}' is not a dye`);
  }
  const palette = dyePouchSpritePalette(dye.color);
  return {
    linen: paletteHex(palette, "p"),
    linen_shade: paletteHex(palette, "P"),
    cord: paletteHex(palette, "c"),
    powder: paletteHex(palette, "M"),
    powder_light: paletteHex(palette, "L"),
    powder_shade: paletteHex(palette, "D"),
  };
}

/** Every dye pouch's look, by item type id (built once). */
export const DYE_POUCH_MODEL_LOOKS: Readonly<Record<DyeItemTypeId, IDyePouchModelLook>> = Object.fromEntries(
  DYE_ITEM_TYPE_IDS.map((item_type_id) => [item_type_id, buildDyePouchModelLook(item_type_id)]),
) as Record<DyeItemTypeId, IDyePouchModelLook>;
