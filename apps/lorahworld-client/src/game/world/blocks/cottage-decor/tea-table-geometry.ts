// tea-table-geometry.ts
//
// The `tea_table` shape: a little round oak table on a turned pedestal and
// a round foot, under a lace cloth that hangs over its edge, set for tea —
// a rose-sprigged china teapot with its spout, handle and lid, two cups on
// their saucers, and a plate of pink and cream cakes. One vertex-coloured
// geometry on the cell floor, inside the cell.

import { CylinderGeometry, SphereGeometry, TorusGeometry, type BufferGeometry } from "three";
import { box, merge, placed } from "./decor-parts";

export const TEA_TABLE_WOOD_COLOR = "#A27448" as const satisfies string;
export const TEA_TABLE_CLOTH_COLOR = "#FBF6EC" as const satisfies string;
export const TEA_TABLE_LACE_COLOR = "#EDE3D1" as const satisfies string;
export const TEA_TABLE_CHINA_COLOR = "#F8F5EF" as const satisfies string;
export const TEA_TABLE_SPRIG_COLOR = "#E58FA6" as const satisfies string;
export const TEA_TABLE_TEA_COLOR = "#9C5A2E" as const satisfies string;
export const TEA_TABLE_CAKE_COLORS = ["#F4B6C6", "#FBE7C2", "#F4B6C6"] as const satisfies readonly string[];

/** How high the cloth over the table's top lies: where the tea set stands. */
export const TEA_TABLE_HEIGHT = 0.66 as const satisfies number;
/** The cloth's radius (it hangs a little past the top). */
export const TEA_TABLE_CLOTH_RADIUS = 0.44 as const satisfies number;

/** A china cup on its saucer at (x, z), tea in it. */
function cupParts(x: number, z: number): BufferGeometry[] {
  const top: number = TEA_TABLE_HEIGHT;
  return [
    placed(new CylinderGeometry(0.065, 0.06, 0.012, 12), [x, top + 0.006, z], TEA_TABLE_CHINA_COLOR),
    placed(new CylinderGeometry(0.04, 0.03, 0.05, 10), [x, top + 0.037, z], TEA_TABLE_CHINA_COLOR),
    placed(new CylinderGeometry(0.034, 0.034, 0.004, 10), [x, top + 0.06, z], TEA_TABLE_TEA_COLOR),
    placed(new TorusGeometry(0.016, 0.005, 4, 8), [x + 0.045, top + 0.038, z], TEA_TABLE_CHINA_COLOR),
  ];
}

/** The teapot at (x, z): a squat china belly with a pink sprig, its spout, handle and lid. */
function teapotParts(x: number, z: number): BufferGeometry[] {
  const base: number = TEA_TABLE_HEIGHT;
  const belly = new SphereGeometry(0.085, 12, 8);
  belly.scale(1, 0.8, 1);
  const spout = new CylinderGeometry(0.012, 0.02, 0.1, 6);
  spout.rotateZ(-0.9);
  const sprig = new SphereGeometry(0.03, 6, 4);
  sprig.scale(1, 0.6, 0.35);
  return [
    placed(belly, [x, base + 0.07, z], TEA_TABLE_CHINA_COLOR),
    placed(sprig, [x, base + 0.08, z + 0.078], TEA_TABLE_SPRIG_COLOR),
    placed(spout, [x + 0.1, base + 0.09, z], TEA_TABLE_CHINA_COLOR),
    placed(new TorusGeometry(0.035, 0.009, 4, 10), [x - 0.095, base + 0.075, z], TEA_TABLE_CHINA_COLOR),
    placed(new CylinderGeometry(0.035, 0.05, 0.02, 10), [x, base + 0.14, z], TEA_TABLE_CHINA_COLOR),
    placed(new SphereGeometry(0.014, 6, 4), [x, base + 0.16, z], TEA_TABLE_SPRIG_COLOR),
  ];
}

export function createTeaTableGeometry(): BufferGeometry {
  const top: number = TEA_TABLE_HEIGHT;
  const parts: BufferGeometry[] = [
    // The foot, the turned pedestal and the top under its cloth
    placed(new CylinderGeometry(0.17, 0.2, 0.04, 14), [0, 0.02, 0], TEA_TABLE_WOOD_COLOR),
    placed(new CylinderGeometry(0.04, 0.06, top - 0.06, 8), [0, (top - 0.06) / 2 + 0.02, 0], TEA_TABLE_WOOD_COLOR),
    placed(new CylinderGeometry(0.38, 0.38, 0.03, 18), [0, top - 0.035, 0], TEA_TABLE_WOOD_COLOR),
    placed(new CylinderGeometry(TEA_TABLE_CLOTH_RADIUS, TEA_TABLE_CLOTH_RADIUS, 0.012, 20), [0, top - 0.006, 0], TEA_TABLE_CLOTH_COLOR),
    // ...the lace hanging over the edge
    placed(new CylinderGeometry(TEA_TABLE_CLOTH_RADIUS, TEA_TABLE_CLOTH_RADIUS + 0.02, 0.12, 20, 1, true), [0, top - 0.07, 0], TEA_TABLE_LACE_COLOR),
    // The tea set: the pot, two cups and a plate of cakes
    ...teapotParts(-0.13, -0.06),
    ...cupParts(0.15, -0.14),
    ...cupParts(0.16, 0.14),
    placed(new CylinderGeometry(0.1, 0.09, 0.012, 14), [-0.06, top + 0.006, 0.2], TEA_TABLE_CHINA_COLOR),
  ];
  TEA_TABLE_CAKE_COLORS.forEach((color, i) => {
    const x: number = -0.11 + i * 0.05;
    parts.push(box([x - 0.02, top + 0.012, 0.18], [x + 0.02, top + 0.045, 0.22], color));
  });
  return merge(parts, "tea table");
}
