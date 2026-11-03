// render-surface-texture.ts
//
// Renders a surface recipe (surface-recipe.ts) into a tileable RGBA image:
// the base colour shaded by the broad noise, then the recipe's layers in a
// fixed order — bark stripes, strata, growth rings, cracks, flecks, bricks,
// fieldstones — then its scattered motifs, and last the softening pass that
// brushes the whole texture gently. Every layer wraps at the image edge, so
// both the 4-unit terrain tile and the 1-unit block face of one recipe are
// seamless and, at the shared pixel density, visibly the same material.

import {
  clampByte,
  mix,
  scale,
  type IPixelImage,
  type RGB,
} from "./pixel-image";
import { fractalTileableNoise, speckle } from "./surface-noise";
import { applySurfaceMotifs } from "./surface-motifs";
import { DEFAULT_SURFACE_SOFTNESS, softenSurfacePixels } from "./surface-softening";
import type { ISurfaceTextureRecipe } from "./surface-recipe";
import { applyBrickLayer, applyFieldstoneLayer } from "../masonry-texture-layers";

/**
 * How far a fleck is drawn towards its colour: enough to read as a speck of
 * something, never a hard pixel of it.
 */
export const FLECK_BLEND = 0.55 as const satisfies number;

/** The colour of pixel (x, y) from the recipe's noise-driven layers, before motifs and softening. */
function layeredColorAt(recipe: ISurfaceTextureRecipe, x: number, y: number, size: number): RGB {
  const noise = fractalTileableNoise(recipe.seed, x, y, size);
  let color: RGB = scale(recipe.base, 1 + (noise - 0.5) * 2 * recipe.contrast);
  if (recipe.bark) {
    // Darker columns whose position wobbles with the noise: bark rings
    // seen from the side.
    const wobble = (noise - 0.5) * 2;
    const column = (x + wobble + size) % recipe.bark.period;
    if (column < 1) {
      color = mix(color, recipe.bark.color, 0.8);
    }
  }
  if (recipe.strata) {
    const wobble = (noise - 0.5) * 2;
    const row = (y + wobble + size) % recipe.strata.period;
    if (row < 1) {
      color = mix(color, recipe.strata.color, 0.7);
    }
  }
  if (recipe.rings) {
    const { spacing, wobble, rim } = recipe.rings;
    const radius = Math.abs(
      Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) + (noise - 0.5) * 2 * wobble,
    );
    if (radius >= size / 2 - 1) {
      color = mix(color, rim, 0.85);
    } else if (radius % spacing < 1) {
      color = mix(color, recipe.rings.color, 0.75);
    }
  }
  if (recipe.cracks) {
    const distance = Math.abs(noise - 0.5);
    if (distance < recipe.cracks.width) {
      color = mix(color, recipe.cracks.color, 1 - distance / recipe.cracks.width);
    }
  }
  if (recipe.flecks) {
    const roll = speckle(recipe.seed, x, y);
    let threshold = 0;
    for (const fleck of recipe.flecks) {
      threshold += fleck.chance;
      if (roll < threshold) {
        color = mix(color, fleck.color, FLECK_BLEND);
        break;
      }
    }
  }
  if (recipe.bricks) {
    color = applyBrickLayer(color, x, y, size, recipe.seed, recipe.bricks);
  }
  if (recipe.fieldstones) {
    color = applyFieldstoneLayer(color, recipe.base, x, y, size, recipe.seed, recipe.fieldstones);
  }
  return color;
}

/**
 * Renders a surface recipe into a tileable `size`×`size` RGBA image. The
 * noise, the motif grid and the softening all wrap at the image edge.
 */
export function renderSurfaceTexture(
  recipe: ISurfaceTextureRecipe,
  size: number,
): IPixelImage {
  const pixels = new Float32Array(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const color: RGB = layeredColorAt(recipe, x, y, size);
      const offset = (y * size + x) * 3;
      pixels[offset] = color[0];
      pixels[offset + 1] = color[1];
      pixels[offset + 2] = color[2];
    }
  }
  if (recipe.motifs) {
    applySurfaceMotifs(pixels, size, recipe.seed, recipe.motifs);
  }
  const soft: Float32Array = softenSurfacePixels(
    pixels,
    size,
    recipe.softness ?? DEFAULT_SURFACE_SOFTNESS,
  );
  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    data[i * 4] = clampByte(soft[i * 3]!);
    data[i * 4 + 1] = clampByte(soft[i * 3 + 1]!);
    data[i * 4 + 2] = clampByte(soft[i * 3 + 2]!);
    data[i * 4 + 3] = 255;
  }
  return { width: size, height: size, data };
}
