// surface-recipe.ts
//
// A surface recipe: a material's base colour plus a few noise-driven layers
// — speckles, grains, cracks, bark rings, masonry, scattered motifs — and how
// softly the finished texture is brushed. Terrain tiles and cube block
// faces are all rendered from these (render-surface-texture.ts).

import type { RGB } from "./pixel-image";
import type { IBrickLayer, IFieldstoneLayer } from "../masonry-texture-layers";
import type { ISurfaceMotif } from "./surface-motifs";

export interface ISurfaceTextureRecipe {
  readonly seed: number;
  readonly base: RGB;
  /** Brightness swing from the broad noise (0 = flat colour, 0.3 = strong). */
  readonly contrast: number;
  /** Flecks: chance per pixel and the colour they are drawn in. */
  readonly flecks?: readonly { chance: number; color: RGB }[];
  /**
   * Thin dark seams where the broad noise crosses a threshold — stone
   * cracks, the seams between sand ripples.
   */
  readonly cracks?: { color: RGB; width: number };
  /** Vertical bark stripes (wood) — darker columns wobbled by the noise. */
  readonly bark?: { color: RGB; period: number };
  /**
   * Horizontal bedding (layered rock like sandstone) — a band of `color`
   * every `period` rows, wobbled by the noise so the layers meander.
   */
  readonly strata?: { color: RGB; period: number };
  /**
   * Growth rings around the centre of the image (the cut end of a log, the
   * flesh of a cactus): a ring every `spacing` pixels, wobbled by the noise
   * up to `wobble` pixels so they are not perfect circles, inside a `rim`
   * one pixel wide where the bark shows. For 1-unit block faces, not the
   * tiling terrain — a ring pattern does not repeat.
   */
  readonly rings?: { color: RGB; spacing: number; wobble: number; rim: RGB };
  /**
   * Masonry laid over everything above (masonry-texture-layers.ts):
   * square-cut bricks in staggered courses between mortar lines (stone
   * bricks), or rounded fieldstones of varying shades packed in mortar
   * (cobblestone). The noise and flecks beneath stay as the stone's grain.
   */
  readonly bricks?: IBrickLayer;
  readonly fieldstones?: IFieldstoneLayer;
  /**
   * Little hand-drawn shapes scattered evenly over everything above — grass
   * tufts, meadow flowers, pebbles, fallen leaves (surface-motifs.ts).
   */
  readonly motifs?: readonly ISurfaceMotif[];
  /**
   * How softly the finished texture is brushed: each pixel drawn this far
   * towards the blur of its neighbours (surface-softening.ts). Omitted is
   * `DEFAULT_SURFACE_SOFTNESS`; 0 keeps every pixel as drawn.
   */
  readonly softness?: number;
}
