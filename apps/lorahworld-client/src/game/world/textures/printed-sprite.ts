// printed-sprite.ts
//
// Icons of printed cloth (see @lorahworld/common's FabricPattern): a
// garment's silhouette whose cloth texels take its print at icon scale
// (`fabricIconRole`) in its own colours, so a polka-dot skirt's icon is
// spotted and a gingham dress's checked. Cloth keys: `f` lit cloth, `g`
// cloth in a fold's shade, `h` a seam or waistband (the cloth's colour,
// darker and unprinted); any other key comes from the palette passed in.

import type { IWearablePattern } from "@lorahworld/common/Equipment";
import { getItemTypeDefinition, type ItemTypeId } from "@lorahworld/common/Inventory";
import { fabricIconRole, fabricRoleColor } from "@/game/equipment/fabric/fabric-pattern-tiles";
import { hexToRgb, resolveFabricColors } from "@/game/equipment/fabric/fabric";
import type { IPixelImage, RGB } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

const FOLD_SHADE: number = 0.84;
const SEAM_SHADE: number = 0.66;

function shade(color: RGB, factor: number): RGB {
  return [color[0] * factor, color[1] * factor, color[2] * factor];
}

/** Rasterize a garment icon whose `f` / `g` / `h` texels are printed cloth of `color`. */
export function rasterizePrintedSprite(
  rows: readonly string[],
  color: string,
  pattern: IWearablePattern,
  palette: SpritePalette = {},
): IPixelImage {
  const fabric = resolveFabricColors(color, pattern);
  // Cloth keys are drawn per texel below; give them a stand-in so the rows rasterize
  const image: IPixelImage = rasterizeSprite(rows, {
    ...palette,
    f: [0, 0, 0, 255],
    g: [0, 0, 0, 255],
    h: [0, 0, 0, 255],
  });
  rows.forEach((row: string, y: number) => {
    for (let x = 0; x < row.length; x++) {
      const key: string = row[x]!;
      if (key !== "f" && key !== "g" && key !== "h") {
        continue;
      }
      const printed: RGB =
        key === "h" ? shade(hexToRgb(color), SEAM_SHADE) : fabricRoleColor(fabricIconRole(pattern.pattern_id, x, y), fabric);
      const lit: RGB = key === "g" ? shade(printed, FOLD_SHADE) : printed;
      const offset: number = (y * row.length + x) * 4;
      image.data[offset] = Math.round(lit[0]);
      image.data[offset + 1] = Math.round(lit[1]);
      image.data[offset + 2] = Math.round(lit[2]);
    }
  });
  return image;
}

/** A printed item's icon: its silhouette in its own print and colours. */
export function rasterizePrintedItemSprite(
  item_type_id: ItemTypeId,
  rows: readonly string[],
  palette: SpritePalette = {},
): IPixelImage {
  const wearable = getItemTypeDefinition(item_type_id).wearable;
  if (!wearable?.pattern) {
    throw new Error(`'${item_type_id}' is not printed cloth`);
  }
  return rasterizePrintedSprite(rows, wearable.default_color, wearable.pattern, palette);
}
