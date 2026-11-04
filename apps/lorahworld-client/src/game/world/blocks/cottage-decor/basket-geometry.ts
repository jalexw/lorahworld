// basket-geometry.ts
//
// The `basket` shape: a lidded wicker picnic hamper on the cell floor —
// its sides woven in bands of light and dark straw, a lid a little larger
// than the body, a corner of red-and-white gingham cloth peeking out from
// under the lid at the front (+z), and a bent handle arching over the lid.
// One vertex-coloured geometry.

import { BoxGeometry, Color, TorusGeometry, type BufferGeometry } from "three";
import { paintGeometryWith } from "../paint-geometry";
import { box, merge, placed } from "./decor-parts";

export const BASKET_WICKER_LIGHT_COLOR = "#D9B474" as const satisfies string;
export const BASKET_WICKER_DARK_COLOR = "#B48A4C" as const satisfies string;
export const BASKET_LID_COLOR = "#C99E5E" as const satisfies string;
export const BASKET_GINGHAM_RED_COLOR = "#D9585E" as const satisfies string;
export const BASKET_GINGHAM_WHITE_COLOR = "#FBF4EA" as const satisfies string;

/** The hamper's body: its half width (x), half depth (z) and height. */
export const BASKET_HALF_WIDTH = 0.28 as const satisfies number;
export const BASKET_HALF_DEPTH = 0.2 as const satisfies number;
export const BASKET_HEIGHT = 0.32 as const satisfies number;
/** The handle's arch: its radius and the thickness of the willow. */
const HANDLE_RADIUS: number = BASKET_HALF_WIDTH - 0.04;
const HANDLE_TUBE = 0.018;
/** How high the top of the handle's arch stands. */
export const BASKET_HANDLE_TOP: number = BASKET_HEIGHT + 0.04 + HANDLE_RADIUS + HANDLE_TUBE;

const LIGHT = new Color(BASKET_WICKER_LIGHT_COLOR);
const DARK = new Color(BASKET_WICKER_DARK_COLOR);

/** The weave: bands of light and dark straw up the sides, checked across them. */
export function wickerColorAt(x: number, y: number, z: number): readonly [number, number, number] {
  const band: number = Math.floor(y / 0.04);
  const across: number = Math.floor((x + z + 1) / 0.08);
  const color: Color = (band + across) % 2 === 0 ? LIGHT : DARK;
  return [color.r, color.g, color.b];
}

export function createBasketGeometry(): BufferGeometry {
  const w: number = BASKET_HALF_WIDTH;
  const d: number = BASKET_HALF_DEPTH;
  const h: number = BASKET_HEIGHT;
  // The body, subdivided so the weave's bands have vertices to paint
  const body = new BoxGeometry(2 * w, h, 2 * d, 7, 8, 5).toNonIndexed();
  body.translate(0, h / 2, 0);
  const parts: BufferGeometry[] = [
    paintGeometryWith(body, wickerColorAt),
    box([-w - 0.02, h, -d - 0.02], [w + 0.02, h + 0.04, d + 0.02], BASKET_LID_COLOR),
  ];
  // The gingham cloth peeking from under the lid's front edge: checks of red and white
  for (let i = 0; i < 4; i++) {
    const x0: number = -0.16 + i * 0.08;
    parts.push(
      box([x0, h - 0.06, d], [x0 + 0.08, h - 0.01, d + 0.025], i % 2 === 0 ? BASKET_GINGHAM_RED_COLOR : BASKET_GINGHAM_WHITE_COLOR),
    );
  }
  // The handle: half a ring of bent willow from side to side over the lid
  const handle = new TorusGeometry(HANDLE_RADIUS, HANDLE_TUBE, 5, 12, Math.PI);
  parts.push(placed(handle, [0, h + 0.04, 0], BASKET_WICKER_DARK_COLOR));
  return merge(parts, "picnic basket");
}
