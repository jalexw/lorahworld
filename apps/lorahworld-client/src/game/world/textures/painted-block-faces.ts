// painted-block-faces.ts
//
// Every block drawn from painted faces (painted-block-face.ts): the
// crafting stations (crafting-station-face-textures.ts) and the painted
// cottage blocks — the hay bale, the bookshelf and the woven rug
// (cottage-face-textures.ts) — and the painted village blocks, the timber
// frame and the barrel (village-face-textures.ts) — and the cottagecore
// decorations: the pantry shelf, the crockery dresser, the patchwork quilt
// and the picnic blanket (cottage-decor-face-textures.ts) — and the castle's
// chiseled stone bricks and arrow slit (fortress-face-textures.ts) — and
// the crate and the woodpile (yard-face-textures.ts).
// block-face-textures.ts draws these instead
// of plain recipes, and takes each face's ground recipe as the block's
// per-face recipe.

import type { BlockType } from "@lorahworld/common/Blocks";
import type { IPaintedBlockFace, PaintedBlockFace } from "./painted-block-face";
import { CRAFTING_STATION_FACES } from "./crafting-station-face-textures";
import { COTTAGE_PAINTED_FACES } from "./cottage-face-textures";
import { VILLAGE_PAINTED_FACES } from "./village-face-textures";
import { COTTAGE_DECOR_PAINTED_FACES } from "./cottage-decor-face-textures";
import { FORTRESS_PAINTED_FACES } from "./fortress-face-textures";
import { YARD_PAINTED_FACES } from "./yard-face-textures";

/**
 * A painted block's faces. `end` is for a block whose front and back look
 * unlike its other two sides (a woodpile's cut ends); without it they are
 * the `side`'s.
 */
export type PaintedBlockFaces = Readonly<Record<PaintedBlockFace, IPaintedBlockFace>> & {
  readonly end?: IPaintedBlockFace;
};

export const PAINTED_BLOCK_FACES: Partial<Record<BlockType, PaintedBlockFaces>> = {
  ...CRAFTING_STATION_FACES,
  ...COTTAGE_PAINTED_FACES,
  ...VILLAGE_PAINTED_FACES,
  ...COTTAGE_DECOR_PAINTED_FACES,
  ...FORTRESS_PAINTED_FACES,
  ...YARD_PAINTED_FACES,
};

/** Whether a block type is drawn from painted faces (a crafting station, a bookshelf...). */
export function isPaintedBlockType(block_type: BlockType): boolean {
  return PAINTED_BLOCK_FACES[block_type] !== undefined;
}

/** A painted block's faces (it throws for a block that is not painted). */
export function getPaintedBlockFaces(block_type: BlockType): PaintedBlockFaces {
  const faces = PAINTED_BLOCK_FACES[block_type];
  if (!faces) {
    throw new Error(`Block ${block_type} has no painted faces`);
  }
  return faces;
}
