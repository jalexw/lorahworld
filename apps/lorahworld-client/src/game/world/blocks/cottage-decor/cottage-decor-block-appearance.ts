// cottage-decor-block-appearance.ts
//
// How the cottagecore decorations' shapes look (see the common package's
// cottage-decor-block-types.ts), split out of block-appearance.ts, one
// module a shape: the candles (`candles-geometry.ts` — with a self-lit
// flame group), the picnic basket (`basket-geometry.ts`), the tea table
// (`tea-table-geometry.ts`) and the rose trellis (`trellis-geometry.ts`).
// The pantry shelf and the crockery dresser are painted cubes and the
// quilt and the picnic blanket painted carpets (textures/cottage-decor-
// face-textures.ts); the white picket fence is picket-fence-appearance.ts'.

import { MeshStandardMaterial, type BufferGeometry } from "three";
import type { BlockShape } from "@lorahworld/common/Blocks";
import { createCandlesGeometry, createCandlesMaterial } from "./candles-geometry";
import { createBasketGeometry } from "./basket-geometry";
import { createTeaTableGeometry } from "./tea-table-geometry";
import { createTrellisGeometry } from "./trellis-geometry";

/** The geometry of a cottagecore shape, or null for every other shape. */
export function createCottageDecorShapeGeometry(shape: BlockShape): BufferGeometry | null {
  switch (shape) {
    case "candles":
      return createCandlesGeometry();
    case "basket":
      return createBasketGeometry();
    case "tea_table":
      return createTeaTableGeometry();
    case "trellis":
      return createTrellisGeometry();
    default:
      return null;
  }
}

/** The material (set) of a cottagecore shape, or null for every other shape. */
export function createCottageDecorShapeMaterial(
  shape: BlockShape,
): MeshStandardMaterial | MeshStandardMaterial[] | null {
  switch (shape) {
    case "candles":
      return createCandlesMaterial();
    case "basket":
    case "tea_table":
    case "trellis":
      // Flat-shaded vertex colours, like the furniture's oak
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
    default:
      return null;
  }
}
