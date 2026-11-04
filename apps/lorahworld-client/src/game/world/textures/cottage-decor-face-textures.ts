// cottage-decor-face-textures.ts
//
// The cottagecore decorations' painted faces (see the common package's
// cottage-decor-block-types.ts): the pantry shelf's jars of preserves
// (cottage-decor-faces/pantry-shelf-faces.ts), the crockery dresser's
// plates and teacups (crockery-dresser-faces.ts), the patchwork quilt
// (patchwork-quilt-faces.ts) and the gingham picnic blanket
// (picnic-blanket-faces.ts). The candles, the basket, the tea table and the
// trellis are vertex-coloured shapes with no texture
// (blocks/cottage-decor/).

import type { CottageDecorBlockType } from "@lorahworld/common/Blocks";
import type { IPaintedBlockFace, PaintedBlockFace } from "./painted-block-face";
import { PANTRY_SHELF_FACES } from "./cottage-decor-faces/pantry-shelf-faces";
import { CROCKERY_DRESSER_FACES } from "./cottage-decor-faces/crockery-dresser-faces";
import { PATCHWORK_QUILT_FACES } from "./cottage-decor-faces/patchwork-quilt-faces";
import { PICNIC_BLANKET_FACES } from "./cottage-decor-faces/picnic-blanket-faces";

export const COTTAGE_DECOR_PAINTED_FACES: Partial<
  Record<CottageDecorBlockType, Readonly<Record<PaintedBlockFace, IPaintedBlockFace>>>
> = {
  PANTRY_SHELF: PANTRY_SHELF_FACES,
  CROCKERY_DRESSER: CROCKERY_DRESSER_FACES,
  PATCHWORK_QUILT: PATCHWORK_QUILT_FACES,
  PICNIC_BLANKET: PICNIC_BLANKET_FACES,
};
