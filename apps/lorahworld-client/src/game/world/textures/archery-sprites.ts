// archery-sprites.ts
//
// The hotbar icons of the archery kit (see @lorahworld/common/Archery),
// hand-drawn as 16×16 palette sprites like the tools: each bow lies on the
// diagonal with its limbs arcing up and left of a straight string, and the
// arrow points up and right, head first. The palettes match the 3D models
// (`game/items/bow/bow-geometry.ts`, `game/items/arrow/ArrowMesh.tsx`).

import type { ArcheryItemTypeId } from "@lorahworld/common/Inventory";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

const HUNTING_BOW_SPRITE: readonly string[] = [
  "................",
  "................",
  "...........wwd..",
  "........www.s...",
  "......wwwdds....",
  ".....ggdd.s.....",
  "....wgGG.s......",
  "....wGG.s.......",
  "...wwd.s........",
  "...wd.s.........",
  "...wds..........",
  "..w.s...........",
  "..ws............",
  "..d.............",
  "................",
  "................",
];

const LONGBOW_SPRITE: readonly string[] = [
  "................",
  "............wwd.",
  ".........www.s..",
  ".......wwwdds...",
  "......gwdd.s....",
  ".....gGd..s.....",
  "....wGG..s......",
  "...wwd..s.......",
  "...wd..s........",
  "..wwd.s.........",
  "..wd.s..........",
  "..wds...........",
  ".w.s............",
  ".ws.............",
  ".d..............",
  "................",
];

const ARROW_SPRITE: readonly string[] = [
  "................",
  ".............hH.",
  "............hhH.",
  "...........whh..",
  "..........w.....",
  ".........w......",
  "........w.......",
  ".......w........",
  "......w.........",
  ".....w..........",
  "..rrw...........",
  ".r.wf...........",
  "..w.ff..........",
  ".n.f............",
  "................",
  "................",
];

const HUNTING_BOW_PALETTE: SpritePalette = {
  w: [139, 90, 43, 255], // yew
  d: [107, 68, 32, 255], // yew, shaded side and the tips
  g: [74, 47, 26, 255], // leather grip
  G: [58, 36, 20, 255], // leather grip, shaded
  s: [239, 230, 207, 255], // gut string
};

const LONGBOW_PALETTE: SpritePalette = {
  w: [196, 154, 90, 255], // pale ash
  d: [156, 118, 64, 255], // ash, shaded side and the tips
  g: [59, 82, 48, 255], // green-dyed grip
  G: [44, 62, 36, 255], // green-dyed grip, shaded
  s: [244, 239, 224, 255], // linen string
};

const ARROW_PALETTE: SpritePalette = {
  w: [185, 138, 82, 255], // shaft
  h: [93, 97, 102, 255], // flint head
  H: [150, 155, 160, 255], // the head's knapped edge
  r: [192, 57, 43, 255], // the red cock feather
  f: [233, 228, 216, 255], // goose fletching
  n: [90, 60, 35, 255], // nock
};

export const ARCHERY_SPRITES: Record<ArcheryItemTypeId, () => IPixelImage> = {
  hunting_bow: () => rasterizeSprite(HUNTING_BOW_SPRITE, HUNTING_BOW_PALETTE),
  longbow: () => rasterizeSprite(LONGBOW_SPRITE, LONGBOW_PALETTE),
  arrow: () => rasterizeSprite(ARROW_SPRITE, ARROW_PALETTE),
};
