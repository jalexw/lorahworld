// potion-sprites.ts
//
// The hotbar icons of the glass flask and the potions (see
// @lorahworld/common/Potions): one parametric flask — a cork in a narrow
// neck with a lip, a round body of glass with a glint at its shoulder —
// drawn empty for the `glass_flask` and filled two-thirds up with each
// potion's own colours (its `colors`, lightest at the surface, darkest
// low and to the right). Rendered into public/items by
// `scripts/render-item-icons.ts`; the held model (`game/items/PotionModel.tsx`)
// is painted from the same palette, so the flask in hand is the one in
// the hotbar.

import {
  listPotionDefinitions,
  type IPotionColors,
} from "@lorahworld/common/Potions";
import type { ItemTypeId, PotionItemTypeId } from "@lorahworld/common/Inventory";
import type { IPixelImage, RGBA } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

const SIZE = 16;

/** The flask's round body: its centre and radius, in pixels. */
export const FLASK_BODY = { x: 8, y: 10.2, r: 5.7 } as const;

/** The neck's columns (inclusive), and the rows of the lip, the neck and the cork. */
const NECK_LEFT = 6;
const NECK_RIGHT = 9;
const LIP_ROW = 3;
const NECK_BOTTOM_ROW = 5;
const CORK_ROWS = [1, 2] as const;

/** The first row of liquid in a filled flask: about two-thirds full. */
export const FLASK_LIQUID_TOP_ROW = 9;

/**
 * The flask as palette rows: `k`/`K` the cork, `o` the glass's edge, `e`
 * empty glass, `h` a glint, and — filled — `L` the liquid's surface, `M`
 * its body and `D` its shadow.
 */
export function flaskSpriteRows(filled: boolean): string[] {
  const rows: string[] = [];
  for (let y = 0; y < SIZE; y++) {
    let row = "";
    for (let x = 0; x < SIZE; x++) {
      row += flaskPixel(x, y, filled);
    }
    rows.push(row);
  }
  return rows;
}

function flaskPixel(x: number, y: number, filled: boolean): string {
  // The cork, shaded on its right
  if ((CORK_ROWS as readonly number[]).includes(y) && x >= NECK_LEFT && x <= NECK_RIGHT) {
    return x === NECK_RIGHT || (y === CORK_ROWS[1] && x === NECK_RIGHT - 1) ? "K" : "k";
  }
  // The lip round the mouth
  if (y === LIP_ROW && x >= NECK_LEFT - 1 && x <= NECK_RIGHT + 1) {
    return "o";
  }
  // The neck: glass walls round an empty throat, a glint down its left
  if (y > LIP_ROW && y <= NECK_BOTTOM_ROW && x >= NECK_LEFT && x <= NECK_RIGHT) {
    if (x === NECK_LEFT || x === NECK_RIGHT) {
      return "o";
    }
    return x === NECK_LEFT + 1 && y < NECK_BOTTOM_ROW ? "h" : "e";
  }
  // The round body
  const dx: number = x + 0.5 - FLASK_BODY.x;
  const dy: number = y + 0.5 - FLASK_BODY.y;
  const d: number = Math.hypot(dx, dy);
  if (d > FLASK_BODY.r) {
    return ".";
  }
  // Where the neck opens into the body the wall gives way
  if (d > FLASK_BODY.r - 1 && !(y <= NECK_BOTTOM_ROW + 1 && x > NECK_LEFT && x < NECK_RIGHT)) {
    return "o";
  }
  if (Math.hypot(dx + 2.6, dy + 1.8) < 1.1) {
    return "h";
  }
  if (!filled || y < FLASK_LIQUID_TOP_ROW) {
    return "e";
  }
  if (y === FLASK_LIQUID_TOP_ROW) {
    return "L";
  }
  return dx + dy > 3 ? "D" : "M";
}

/** `#rrggbb` as an opaque palette colour. */
export function hexToRGBA(hex: string, alpha: number = 255): RGBA {
  const value: number = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff, alpha];
}

/** The cork and the glass, shared by every flask. */
export const FLASK_SPRITE_PALETTE: SpritePalette = {
  k: [184, 136, 84, 255], // the cork
  K: [132, 92, 52, 255], // the cork, shaded
  o: [128, 166, 186, 255], // the glass's edge
  e: [200, 228, 240, 110], // empty glass, seen through
  h: [255, 255, 255, 235], // a glint
};

/** A filled flask's palette: the glass and cork, and the potion's colours. */
export function potionSpritePalette(colors: IPotionColors): SpritePalette {
  return {
    ...FLASK_SPRITE_PALETTE,
    L: hexToRGBA(colors.light),
    M: hexToRGBA(colors.mid),
    D: hexToRGBA(colors.dark),
  };
}

export function renderGlassFlaskSprite(): IPixelImage {
  return rasterizeSprite(flaskSpriteRows(false), FLASK_SPRITE_PALETTE);
}

export function renderPotionSprite(colors: IPotionColors): IPixelImage {
  return rasterizeSprite(flaskSpriteRows(true), potionSpritePalette(colors));
}

/** The flask and potion icons derived from sprites, by item type id. */
export const POTION_SPRITES: Readonly<Record<"glass_flask" | PotionItemTypeId, () => IPixelImage>> =
  {
    glass_flask: renderGlassFlaskSprite,
    ...(Object.fromEntries(
      listPotionDefinitions().map((potion) => [
        potion.item_type_id,
        (): IPixelImage => renderPotionSprite(potion.colors),
      ]),
    ) as Record<PotionItemTypeId, () => IPixelImage>),
  };

/** Whether an item is drawn as a flask (the glass flask or a potion). */
export function isFlaskItemType(item_type_id: ItemTypeId): boolean {
  return item_type_id in POTION_SPRITES;
}
