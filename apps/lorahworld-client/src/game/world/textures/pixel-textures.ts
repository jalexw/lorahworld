// pixel-textures.ts
//
// Procedural pixel-art textures for the terrain and the voxel blocks. There
// are no texture asset files: every texture is a hand-authored *recipe* (a
// base colour plus a few noise-driven layers — speckles, grains, cracks,
// bark rings), rendered deterministically into an RGBA pixel buffer here,
// and wrapped into a three.js texture by `texture-factory.ts`. Keeping the
// pixel maths pure (no DOM, no three.js) is what makes it unit-testable in
// bun, exactly like the synthesized sound effects and animation clips.
//
// Textures are authored at a fixed pixel density (PIXELS_PER_WORLD_UNIT) and
// tile seamlessly: the value noise underneath wraps at the texture edge, so a
// 4-unit terrain texture repeated across a chunk and a 1-unit block face cut
// from the same recipe look like one continuous material. Terrain and block
// faces therefore share recipes — a dirt block matches the dirt cliff band
// it was quarried from. The cube blocks' own recipes (per face where a
// block differs top from side, like a log) live in block-face-textures.ts.

import type { TerrainType } from "@lorahworld/common/Terrain";
import { hashLatticePoint } from "@lorahworld/common/Terrain";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";
import {
  applyBrickLayer,
  applyFieldstoneLayer,
  type IBrickLayer,
  type IFieldstoneLayer,
} from "./masonry-texture-layers";

/** Texels per world unit — the pixel-art density every texture shares. */
export const PIXELS_PER_WORLD_UNIT = 16 as const satisfies number;

/**
 * World units one terrain texture spans before repeating: large enough that
 * the tiling is not obvious across a chunk, small enough to stay a tiny
 * texture. Block faces span exactly one unit (see {@link BLOCK_FACE_TEXTURE_SIZE}).
 */
export const TERRAIN_TEXTURE_WORLD_SPAN = 4 as const satisfies number;
export const TERRAIN_TEXTURE_SIZE =
  TERRAIN_TEXTURE_WORLD_SPAN * PIXELS_PER_WORLD_UNIT;
export const BLOCK_FACE_TEXTURE_SIZE = PIXELS_PER_WORLD_UNIT;
/** Cross-plane sprites (grass tufts, flowers) are one block face in size. */
export const BLOCK_SPRITE_TEXTURE_SIZE = PIXELS_PER_WORLD_UNIT;

export type RGB = readonly [r: number, g: number, b: number];
export type RGBA = readonly [r: number, g: number, b: number, a: number];

export interface IPixelImage {
  readonly width: number;
  readonly height: number;
  /** Row-major RGBA, top row first (the order canvases and PNGs use). */
  readonly data: Uint8ClampedArray;
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mix(a: RGB, b: RGB, t: number): RGB {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function scale(color: RGB, factor: number): RGB {
  return [color[0] * factor, color[1] * factor, color[2] * factor];
}

/**
 * Value noise that wraps every `period` lattice cells, so a texture sampled
 * across `period * cell_size` pixels tiles seamlessly. Lattice coordinates
 * are hashed through the shared terrain-generator hash, so the look is the
 * same in every browser.
 */
export function tileableValueNoise(
  seed: number,
  x: number,
  y: number,
  cell_size: number,
  period: number,
): number {
  const gx = Math.floor(x / cell_size);
  const gy = Math.floor(y / cell_size);
  const tx = smoothstep((x - gx * cell_size) / cell_size);
  const ty = smoothstep((y - gy * cell_size) / cell_size);
  const wrap = (v: number): number => ((v % period) + period) % period;
  const v00 = hashLatticePoint(seed, wrap(gx), wrap(gy));
  const v10 = hashLatticePoint(seed, wrap(gx + 1), wrap(gy));
  const v01 = hashLatticePoint(seed, wrap(gx), wrap(gy + 1));
  const v11 = hashLatticePoint(seed, wrap(gx + 1), wrap(gy + 1));
  return lerp(lerp(v00, v10, tx), lerp(v01, v11, tx), ty);
}

/**
 * Two octaves of tileable noise over a square texture of `size` pixels: a
 * broad octave (cells of `size / 4`) and a fine one (`size / 16`), each
 * wrapping at the texture edge.
 */
function fractalTileableNoise(seed: number, x: number, y: number, size: number): number {
  const coarse_cell = Math.max(1, size / 4);
  const fine_cell = Math.max(1, size / 16);
  const coarse = tileableValueNoise(seed, x, y, coarse_cell, size / coarse_cell);
  const fine = tileableValueNoise(
    (seed + 0x9e3779b9) >>> 0,
    x,
    y,
    fine_cell,
    size / fine_cell,
  );
  return coarse * 0.65 + fine * 0.35;
}

/** Per-pixel white noise in [0, 1), deterministic in the seed. */
function speckle(seed: number, x: number, y: number): number {
  return hashLatticePoint((seed + 0x51ec_c1e5) >>> 0, x, y);
}

/**
 * A surface recipe: the material's base colour, how strongly the broad noise
 * modulates its brightness, and the flecks scattered over it. Terrain tiles
 * and cube block faces are all rendered from these.
 */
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
}

export const TERRAIN_TEXTURE_RECIPES: Record<TerrainType, ISurfaceTextureRecipe> = {
  GRASS: {
    seed: 0x6ea5,
    base: [58, 160, 42],
    contrast: 0.22,
    flecks: [
      { chance: 0.06, color: [118, 200, 70] }, // sunlit blade tips
      { chance: 0.05, color: [30, 104, 28] }, // shaded blades
    ],
  },
  SAND: {
    seed: 0x5a4d,
    base: [232, 216, 160],
    contrast: 0.1,
    flecks: [
      { chance: 0.05, color: [250, 240, 200] },
      { chance: 0.03, color: [196, 176, 120] },
    ],
    cracks: { color: [212, 194, 138], width: 0.03 },
  },
  STONE: {
    seed: 0x570e,
    base: [138, 133, 128],
    contrast: 0.18,
    flecks: [
      { chance: 0.04, color: [168, 164, 158] },
      { chance: 0.03, color: [104, 100, 96] },
    ],
    cracks: { color: [92, 88, 84], width: 0.045 },
  },
  DIRT: {
    seed: 0xd1a7,
    base: [122, 82, 48],
    contrast: 0.2,
    flecks: [
      { chance: 0.05, color: [154, 110, 70] }, // pebbles
      { chance: 0.06, color: [82, 52, 28] }, // dark clods
    ],
  },
  OCEAN: {
    seed: 0x0cea,
    base: [110, 186, 206],
    contrast: 0.12,
    flecks: [{ chance: 0.02, color: [214, 240, 246] }], // glints
    cracks: { color: [170, 222, 236], width: 0.05 }, // wave crests
  },
  SNOW: {
    seed: 0x5a0e,
    base: [236, 240, 246],
    contrast: 0.06,
    flecks: [
      { chance: 0.04, color: [255, 255, 255] }, // sparkle
      { chance: 0.03, color: [206, 216, 232] }, // drifts in shadow
    ],
  },
  ICE: {
    seed: 0x1ce0,
    base: [160, 208, 236],
    contrast: 0.14,
    flecks: [{ chance: 0.03, color: [222, 242, 252] }], // glints
    cracks: { color: [118, 172, 214], width: 0.04 }, // fissures
  },
  GRAVEL: {
    seed: 0x64a7,
    base: [132, 128, 122],
    contrast: 0.16,
    flecks: [
      { chance: 0.1, color: [168, 162, 154] }, // pale pebbles
      { chance: 0.08, color: [92, 88, 84] }, // dark pebbles
      { chance: 0.03, color: [150, 132, 110] }, // the odd brown one
    ],
  },
  DRY_GRASS: {
    seed: 0xd276,
    base: [176, 160, 74],
    contrast: 0.2,
    flecks: [
      { chance: 0.06, color: [214, 196, 104] }, // sun-bleached blades
      { chance: 0.05, color: [128, 112, 50] }, // dry stalks
    ],
  },
  // Grass gone tawny with the season, strewn with fallen leaves in the
  // colours of the trees overhead: maple scarlet and orange, aspen gold,
  // and the brown of leaves that fell first.
  AUTUMN_GRASS: {
    seed: 0xa07e,
    base: [158, 124, 56],
    contrast: 0.2,
    flecks: [
      { chance: 0.07, color: [218, 112, 36] }, // orange leaves
      { chance: 0.05, color: [178, 46, 30] }, // scarlet leaves
      { chance: 0.05, color: [232, 188, 58] }, // gold leaves
      { chance: 0.04, color: [104, 66, 34] }, // brown leaves
      { chance: 0.03, color: [110, 134, 52] }, // the last green blades
    ],
  },
};

/**
 * Renders a surface recipe into a tileable `size`×`size` RGBA image. The
 * noise wraps at the image edge, so both the 4-unit terrain tile and the
 * 1-unit block face of one recipe are seamless and, at the shared pixel
 * density, visibly the same material.
 */
export function renderSurfaceTexture(
  recipe: ISurfaceTextureRecipe,
  size: number,
): IPixelImage {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const noise = fractalTileableNoise(recipe.seed, x, y, size);
      let color: RGB = scale(
        recipe.base,
        1 + (noise - 0.5) * 2 * recipe.contrast,
      );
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
          Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) +
            (noise - 0.5) * 2 * wobble,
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
          color = mix(
            color,
            recipe.cracks.color,
            1 - distance / recipe.cracks.width,
          );
        }
      }
      if (recipe.flecks) {
        const roll = speckle(recipe.seed, x, y);
        let threshold = 0;
        for (const fleck of recipe.flecks) {
          threshold += fleck.chance;
          if (roll < threshold) {
            color = mix(color, fleck.color, 0.85);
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
      const offset = (y * size + x) * 4;
      data[offset] = clampByte(color[0]);
      data[offset + 1] = clampByte(color[1]);
      data[offset + 2] = clampByte(color[2]);
      data[offset + 3] = 255;
    }
  }
  return { width: size, height: size, data };
}

export function renderTerrainTexture(terrain_type: TerrainType): IPixelImage {
  return renderSurfaceTexture(
    TERRAIN_TEXTURE_RECIPES[terrain_type],
    TERRAIN_TEXTURE_SIZE,
  );
}

// ---------------------------------------------------------------------------
// Sprites: the crossed-plane plants and the item icons (rasterized by
// sprite-raster.ts; the flowers live in flower-sprites.ts)
// ---------------------------------------------------------------------------

export { rasterizeSprite } from "./sprite-raster";

const GRASS_PALETTE: SpritePalette = {
  g: [62, 158, 46, 255],
  G: [96, 190, 66, 255],
  d: [36, 110, 34, 255],
};

// A tuft: several blades of three greens fanning out from the ground line.
const TALL_GRASS_SPRITE: readonly string[] = [
  "................",
  "................",
  "......G.........",
  "..d...G....G....",
  "..d..gG....G....",
  "..dg.gG.G..Gd...",
  "...g.gG.G.gGd...",
  "...g.gGdG.gGd.d.",
  ".G.gd.GdG.gG.dd.",
  ".G.gd.Gdg.gg.d..",
  ".Gg.d.Gdg.g.dd..",
  ".Ggdd.gdggg.d...",
  "..gdd.gdg.gdd...",
  "..gd.ggdg.gd....",
  "...ggggdgggd....",
  "...ggggggggg....",
];

export function renderTallGrassSprite(): IPixelImage {
  return rasterizeSprite(TALL_GRASS_SPRITE, GRASS_PALETTE);
}

// A dead bush: a tangle of dry, leafless twigs branching up from a short
// stem, in two browns.
const DEAD_BUSH_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "..t.........t...",
  "...t...t....t...",
  "...t..tT...t....",
  "....t.tT..t.....",
  ".t...tT..t..t...",
  "..t..tT.tT.t....",
  "...t.tTtT.t.....",
  "....tTTTTt......",
  "......TT........",
  "......TT........",
  "......TT........",
  ".....TTTT.......",
  "................",
];

export function renderDeadBushSprite(): IPixelImage {
  return rasterizeSprite(DEAD_BUSH_SPRITE, {
    t: [146, 104, 58, 255], // twigs
    T: [104, 72, 38, 255], // the stem and shaded branches
  });
}

// The stones item icon: three rounded pebbles in a pile.
const STONES_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  "......hhh.......",
  ".....hLLLs......",
  ".....hLLLs......",
  "......sss.......",
  "..hhh.....hhhh..",
  ".hLLLs...hLLLLs.",
  ".hLLLLs..hLLLLs.",
  ".hLLLLs..sLLLLs.",
  "..sssss...ssss..",
  "................",
  "................",
  "................",
];

export function renderStonesSprite(): IPixelImage {
  return rasterizeSprite(STONES_SPRITE, {
    h: [172, 168, 162, 255],
    L: [138, 133, 128, 255],
    s: [96, 92, 88, 255],
  });
}

// Bushes (item icons for the bush blocks, which render as 3D foliage in the
// world): a rounded mass of three greens with a shaded underside. `b` marks
// where the berry bush's berries go — the plain bush paints them as foliage.
const BUSH_PALETTE: SpritePalette = {
  d: [36, 96, 30, 255],
  g: [62, 142, 46, 255],
  G: [96, 176, 66, 255],
};

/** Berry red and its highlight, shared by the berry bush and berries icons. */
const BERRY_RGBA: RGBA = [200, 40, 60, 255];
const BERRY_HIGHLIGHT_RGBA: RGBA = [240, 128, 138, 255];

const BUSH_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  ".....gGGg.......",
  "...gGGbGGGg.....",
  "..gGGgGGGGbGg...",
  ".gGbGGGGgGGGGg..",
  ".gGgGGGbGGGGGGg.",
  ".ggGGGGgGGbGgGg.",
  ".dgggbGGGGgGGgd.",
  ".dggggggGgbgggd.",
  "..ddgggbgggggd..",
  "...dddgggggdd...",
  "....dddddddd....",
  "................",
  "................",
];

export function renderBushSprite(): IPixelImage {
  return rasterizeSprite(BUSH_SPRITE, { ...BUSH_PALETTE, b: BUSH_PALETTE.G! });
}

export function renderBerryBushSprite(): IPixelImage {
  return rasterizeSprite(BUSH_SPRITE, { ...BUSH_PALETTE, b: BERRY_RGBA });
}

// The berries item icon: a handful of berries, each with a highlight, and a
// leaf still attached to the top of the bunch.
const BERRIES_SPRITE: readonly string[] = [
  "................",
  "................",
  "......G.........",
  ".....GGg........",
  "....GGg.........",
  "...bbb.gbb......",
  "..bhbb.bhbb.....",
  "..bbbb.bbbb.....",
  "...bb...bb.bbb..",
  "......bbb.bhbb..",
  ".....bhbb.bbbb..",
  ".....bbbb..bb...",
  "......bb........",
  "................",
  "................",
  "................",
];

export function renderBerriesSprite(): IPixelImage {
  return rasterizeSprite(BERRIES_SPRITE, {
    b: BERRY_RGBA,
    h: BERRY_HIGHLIGHT_RGBA,
    g: BUSH_PALETTE.g!,
    G: BUSH_PALETTE.G!,
  });
}

// The stone axe item icon: a wooden haft rising diagonally with a chipped
// flint head lashed to its top, edge facing right. Drawn here (rather than
// as a checked-in PNG) so the icon shares the tools' palette with the
// held-item model.
const STONE_AXE_SPRITE: readonly string[] = [
  "................",
  "................",
  "........sshh....",
  ".......ssshhh...",
  ".......sLsshh...",
  "......lLLsshh...",
  "......lwlsshh...",
  ".....lwwlssh....",
  ".....wwl..ss....",
  "....dww.........",
  "....dw..........",
  "...dw...........",
  "...dw...........",
  "..dw............",
  "..d.............",
  "................",
];

// A campfire: two crossed charred logs over a ring of grey stones, flames
// licking up in orange and yellow. Drawn here so the hotbar icon shares
// the campfire block's palette.
const CAMPFIRE_SPRITE: readonly string[] = [
  "................",
  "................",
  ".......y........",
  "......yy........",
  "......yyo.......",
  ".....oyyo.......",
  ".....oyyoo..o...",
  "....ooyyyo.oo...",
  "...oooyyyooooo..",
  "...ooooyyoooo...",
  "..s.ooooooooo.s.",
  ".ss.dLLdddLLd.ss",
  ".sssdddLLLdddss.",
  "..ssLLLdddLLLs..",
  "....ssssssss....",
  "................",
];

export function renderCampfireSprite(): IPixelImage {
  return rasterizeSprite(CAMPFIRE_SPRITE, {
    o: [224, 122, 34, 255], // flame
    y: [255, 210, 74, 255], // flame core
    d: [74, 49, 32, 255], // charred log
    L: [110, 74, 36, 255], // log, lit side
    s: [110, 106, 100, 255], // ring of stones
  });
}

export function renderStoneAxeSprite(): IPixelImage {
  return rasterizeSprite(STONE_AXE_SPRITE, {
    w: [138, 90, 43, 255], // haft
    d: [107, 68, 32, 255], // haft, shaded side
    l: [92, 74, 46, 255], // lashing
    s: [138, 133, 128, 255], // flint
    L: [104, 100, 96, 255], // flint, shaded
    h: [172, 168, 162, 255], // the chipped edge
  });
}
