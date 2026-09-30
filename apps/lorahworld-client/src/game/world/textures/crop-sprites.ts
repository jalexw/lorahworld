// crop-sprites.ts
//
// The crops' stalk sprites, one 16×16 palette sprite per growth stage
// (see @lorahworld/common/Farming): the `crop` block shape draws its stalks
// as a hash of four sprite planes standing on its furrowed soil, and the
// renderer picks the sprite by the block's growth stage — so a field of
// wheat visibly sprouts, greens, turns gold and ripens. Keyed by crop block
// type; a new crop is one more entry (the tests insist every crop in the
// farming registry has a sprite for every stage).

import type { BlockType } from "@lorahworld/common/Blocks";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

export interface ICropSpriteDefinition {
  /** One sprite (rows of palette keys) per growth stage, first to last. */
  readonly stages: readonly (readonly string[])[];
  readonly palette: SpritePalette;
}

const WHEAT_PALETTE: SpritePalette = {
  g: [86, 160, 52, 255], // green stalks
  G: [132, 196, 76, 255], // sunlit green
  d: [48, 108, 36, 255], // shaded green at the foot
  t: [176, 180, 66, 255], // turning, yellow-green
  T: [212, 204, 104, 255], // pale ears, not yet ripe
  y: [214, 182, 72, 255], // ripe straw
  Y: [244, 216, 112, 255], // sunlit ears
  b: [168, 118, 42, 255], // the grain in the ears
  o: [150, 112, 42, 255], // dry straw at the foot
};

const WHEAT_STAGES: readonly (readonly string[])[] = [
  // Sprouts: a few green shoots just out of the furrows
  [
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "...G......G.....",
    "..Gg...G..g..G..",
    "..g..G.g..gG.g..",
    ".dg..g.dg.dg.gd.",
  ],
  // Seedlings: short green blades
  [
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "....G......G....",
    "..G.g..G...g..G.",
    "..g.g..g.G.g..g.",
    ".Gg.gG.g.g.gG.g.",
    ".g..g..gdg.g..g.",
    ".g.dg..g.gdg.dg.",
    ".d.dg.dd.gdd.dd.",
  ],
  // Young wheat: tall green stalks
  [
    "................",
    "................",
    "................",
    "................",
    "...G.......G....",
    "...g...G...g..G.",
    ".G.g...g.G.g..g.",
    ".g.g.G.g.g.g..g.",
    ".g.gGg.g.g.gG.g.",
    ".g.g.g.gGg.g.gg.",
    ".gGg.g.g.g.g.g..",
    ".g.g.g.g.gGg.g..",
    ".g.g.gdg.g.g.g..",
    ".gdg.g.gdg.gdg..",
    ".d.g.d.g.d.g.d..",
    ".d.d.d.d.d.d.d..",
  ],
  // Turning gold: full height, pale ears forming on yellow-green stalks
  [
    "................",
    "..T.....T....T..",
    ".TtT...TtT..TtT.",
    ".tTt...tTt..tTt.",
    ".TtT.T.TtT..TtT.",
    "..t.TtTt.t.T.t..",
    "..t.tTt.t.tTtt..",
    "..t..t..t.tTt.t.",
    "..tg.t.gt..t..t.",
    "..g.gt.g.g.t.gg.",
    ".gg.g.gg.g.g.g..",
    ".g..g.g..gGg.g..",
    ".g.dg.g.dg.g.g..",
    ".gdg..gdg..gdg..",
    ".d.g.d.g.d.g.d..",
    ".d.d.d.d.d.d.d..",
  ],
  // Ripe: golden stalks bowed under plump ears of grain
  [
    "..Y.....Y....Y..",
    ".YyY...YyY..YyY.",
    ".yby...yby..yby.",
    ".YyY.Y.YyY..YyY.",
    ".yby.yYyby..yby.",
    "..y.YbyYy.Y..y..",
    "..y.yby.y.yY.y..",
    "..y.YyY.y.byYy..",
    "..y..y..y.yby.y.",
    "..y..y.y.y.y.yy.",
    ".yy.y.yy.y.y.y..",
    ".y..y.y..yyy.y..",
    ".y.oy.y.oy.y.y..",
    ".yoy..yoy..yoy..",
    ".o.y.o.y.o.y.o..",
    ".o.o.o.o.o.o.o..",
  ],
];

export const CROP_SPRITES: Partial<Record<BlockType, ICropSpriteDefinition>> = {
  WHEAT: { stages: WHEAT_STAGES, palette: WHEAT_PALETTE },
};

/** How many stage sprites a crop has (0 for a block that is not a crop). */
export function getCropSpriteStageCount(block_type: BlockType): number {
  return CROP_SPRITES[block_type]?.stages.length ?? 0;
}

/**
 * The stalk sprite of a crop at a growth stage (clamped to its stages).
 * Throws for a block type without crop sprites.
 */
export function renderCropSprite(block_type: BlockType, stage: number): IPixelImage {
  const definition = CROP_SPRITES[block_type];
  if (!definition) {
    throw new Error(`No crop sprites for block type ${block_type}`);
  }
  const index = Math.max(0, Math.min(definition.stages.length - 1, stage));
  return rasterizeSprite(definition.stages[index]!, definition.palette);
}
