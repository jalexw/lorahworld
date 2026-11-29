// bed-block-appearance.ts
//
// The `bed` shape (see the common package's bed-block-types.ts): a snug
// oak bed on the cell floor, authored with its foot to the south (+z) and
// its headboard to the north (-z), so an instance turned by its facing has
// its foot towards whoever set it down. An oak frame on four short posts —
// the head pair running on up as a headboard with a rounded crest rail, the
// foot pair as a lower footboard — rails along both sides, a cream woollen
// mattress, a plump pillow at the head end, and a warm red blanket turned
// down over the foot two-thirds of the mattress with a cream band where it
// folds back, hanging a little over the sides and the foot. One
// vertex-coloured geometry, well inside its cell, drawn with the furniture's
// flat-shaded vertex-colour material. Pure.

import { CylinderGeometry, MeshStandardMaterial, SphereGeometry, type BufferGeometry } from "three";
import { box, merge, placed } from "./cottage-decor/decor-parts";

/** The frame's oak, the mattress's and pillow's cream wool, the blanket's red and its turned-down band. */
export const BED_WOOD_COLOR = "#A27448" as const satisfies string;
export const BED_WOOD_DARK_COLOR = "#8A5E36" as const satisfies string;
export const BED_MATTRESS_COLOR = "#F3EBDA" as const satisfies string;
export const BED_PILLOW_COLOR = "#FBF6EC" as const satisfies string;
export const BED_BLANKET_COLOR = "#B8433A" as const satisfies string;
export const BED_BLANKET_STITCH_COLOR = "#D9675A" as const satisfies string;
export const BED_BAND_COLOR = "#F6EEDD" as const satisfies string;

/** Half the bed's width (x) and length (z): it sits a little inside its cell. */
export const BED_HALF_WIDTH = 0.42 as const satisfies number;
export const BED_HALF_LENGTH = 0.46 as const satisfies number;
/** The top of the mattress. */
export const BED_MATTRESS_TOP = 0.36 as const satisfies number;
/** The top of the headboard's crest rail (the bed's tallest point). */
export const BED_HEADBOARD_TOP = 0.78 as const satisfies number;
/** The top of the footboard. */
export const BED_FOOTBOARD_TOP = 0.5 as const satisfies number;
/** Where the blanket's turned-down edge lies along the bed (z): it covers everything south of it. */
export const BED_BLANKET_EDGE_Z = -0.1 as const satisfies number;

/** The post thickness, and the side rails'. */
const POST: number = 0.07;
const RAIL: number = 0.04;
/** The slatted base the mattress lies on. */
const BASE_BOTTOM: number = 0.12;
const BASE_TOP: number = 0.18;

export function createBedGeometry(): BufferGeometry {
  const w: number = BED_HALF_WIDTH;
  const l: number = BED_HALF_LENGTH;
  const head: number = -l;
  const foot: number = l;
  const mattressMinX: number = -w + RAIL;
  const mattressMaxX: number = w - RAIL;
  const mattressMinZ: number = head + POST;
  const mattressMaxZ: number = foot - POST;

  // The headboard's rounded crest: a log of oak laid across the posts' tops
  const crest = new CylinderGeometry(0.035, 0.035, 2 * w, 10);
  crest.rotateZ(Math.PI / 2);
  // A plump pillow: a squashed ball across most of the bed's width
  const pillow = new SphereGeometry(0.5, 14, 8);
  pillow.scale(0.62, 0.11, 0.2);
  // A cushioned roll where the blanket folds back
  const fold = new CylinderGeometry(0.03, 0.03, 2 * (w - RAIL) + 0.03, 10);
  fold.rotateZ(Math.PI / 2);

  const parts: BufferGeometry[] = [
    // The four posts: the head pair tall, the foot pair lower
    box([-w, 0, head], [-w + POST, BED_HEADBOARD_TOP - 0.03, head + POST], BED_WOOD_COLOR),
    box([w - POST, 0, head], [w, BED_HEADBOARD_TOP - 0.03, head + POST], BED_WOOD_COLOR),
    box([-w, 0, foot - POST], [-w + POST, BED_FOOTBOARD_TOP, foot], BED_WOOD_COLOR),
    box([w - POST, 0, foot - POST], [w, BED_FOOTBOARD_TOP, foot], BED_WOOD_COLOR),
    // The headboard: a panel between the head posts under its crest rail
    box([-w + POST, BASE_TOP, head + 0.015], [w - POST, BED_HEADBOARD_TOP - 0.08, head + POST - 0.015], BED_WOOD_DARK_COLOR),
    placed(crest, [0, BED_HEADBOARD_TOP - 0.035, head + POST / 2], BED_WOOD_COLOR),
    // The footboard: a lower panel between the foot posts, a rail on top
    box([-w + POST, BASE_TOP, foot - POST + 0.015], [w - POST, BED_FOOTBOARD_TOP - 0.05, foot - 0.015], BED_WOOD_DARK_COLOR),
    box([-w, BED_FOOTBOARD_TOP - 0.05, foot - POST - 0.005], [w, BED_FOOTBOARD_TOP, foot], BED_WOOD_COLOR),
    // The side rails the base rests on, and the base itself
    box([-w, BASE_BOTTOM, head + POST], [-w + RAIL, BASE_TOP, foot - POST], BED_WOOD_COLOR),
    box([w - RAIL, BASE_BOTTOM, head + POST], [w, BASE_TOP, foot - POST], BED_WOOD_COLOR),
    box([-w + RAIL, BASE_BOTTOM + 0.01, head + POST], [w - RAIL, BASE_TOP, foot - POST], BED_WOOD_DARK_COLOR),
    // The woollen mattress
    box([mattressMinX, BASE_TOP, mattressMinZ], [mattressMaxX, BED_MATTRESS_TOP, mattressMaxZ], BED_MATTRESS_COLOR),
    // The pillow at the head end
    placed(pillow, [0, BED_MATTRESS_TOP + 0.05, head + POST + 0.13], BED_PILLOW_COLOR),
    // The blanket over the foot two-thirds, hanging a little over the sides and the foot
    box(
      [mattressMinX - 0.02, BASE_TOP + 0.06, BED_BLANKET_EDGE_Z],
      [mattressMaxX + 0.02, BED_MATTRESS_TOP + 0.025, mattressMaxZ + 0.012],
      BED_BLANKET_COLOR,
    ),
    // ...stitched across in a lighter red, like a quilt
    box([mattressMinX - 0.015, BED_MATTRESS_TOP + 0.025, 0.14], [mattressMaxX + 0.015, BED_MATTRESS_TOP + 0.03, 0.155], BED_BLANKET_STITCH_COLOR),
    box([-0.0075, BED_MATTRESS_TOP + 0.025, BED_BLANKET_EDGE_Z + 0.08], [0.0075, BED_MATTRESS_TOP + 0.03, mattressMaxZ], BED_BLANKET_STITCH_COLOR),
    // ...and turned down at its edge: a cream band and the roll of the fold
    box(
      [mattressMinX - 0.025, BED_MATTRESS_TOP + 0.025, BED_BLANKET_EDGE_Z],
      [mattressMaxX + 0.025, BED_MATTRESS_TOP + 0.04, BED_BLANKET_EDGE_Z + 0.07],
      BED_BAND_COLOR,
    ),
    placed(fold, [0, BED_MATTRESS_TOP + 0.03, BED_BLANKET_EDGE_Z], BED_BAND_COLOR),
  ];
  return merge(parts, "bed");
}

/** The bed's material: flat-shaded vertex colours, like the furniture's oak. */
export function createBedMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
}
