// candles-geometry.ts
//
// The `candles` shape: three beeswax candles of different heights standing
// in a little brass dish on the cell floor, wax run down their sides, each
// with a dark wick — and their flames in a second geometry group with its
// own self-lit material, like the lantern's glass, so one instanced mesh
// draws a whole windowsill of them. The light they give is the client's
// block lights' (`CANDLES` in block-lights.ts).

import { Color, CylinderGeometry, MeshStandardMaterial, SphereGeometry, type BufferGeometry } from "three";
import { merge, mergeGroups, placed } from "./decor-parts";

/** The dish's brass, the wax (and its drips a shade deeper), the wick, the flame. */
export const CANDLE_DISH_COLOR = "#C9A45C" as const satisfies string;
export const CANDLE_WAX_COLOR = "#FBF1D6" as const satisfies string;
export const CANDLE_DRIP_COLOR = "#F1E2B8" as const satisfies string;
export const CANDLE_WICK_COLOR = "#3A2E26" as const satisfies string;
export const CANDLE_FLAME_COLOR = "#FFD27A" as const satisfies string;
/** The flames glow their warm gold through the night (the block light uses the same). */
export const CANDLE_GLOW_COLOR = "#FFB45E" as const satisfies string;
export const CANDLE_FLAME_EMISSIVE_INTENSITY = 1.6 as const satisfies number;

/** The candles' geometry groups: the dish and wax first, then the flames. */
export const CANDLES_BODY_GROUP = 0;
export const CANDLES_FLAME_GROUP = 1;

/** How high the dish's rim stands, and each candle: where, how wide, how tall. */
const DISH_HEIGHT = 0.035;
export const CANDLE_STICKS: readonly { x: number; z: number; radius: number; height: number }[] = [
  { x: -0.07, z: -0.04, radius: 0.045, height: 0.34 },
  { x: 0.08, z: -0.02, radius: 0.04, height: 0.24 },
  { x: 0.0, z: 0.08, radius: 0.05, height: 0.16 },
];
/** In the tallest flame: where the candles' light hangs (see block-lights.ts). */
export const CANDLES_LIGHT_HEIGHT: number = DISH_HEIGHT + Math.max(...CANDLE_STICKS.map((c) => c.height)) + 0.08;

export function createCandlesGeometry(): BufferGeometry {
  const body: BufferGeometry[] = [
    placed(new CylinderGeometry(0.2, 0.17, DISH_HEIGHT, 14), [0, DISH_HEIGHT / 2, 0], CANDLE_DISH_COLOR),
  ];
  const flames: BufferGeometry[] = [];
  for (const { x, z, radius, height } of CANDLE_STICKS) {
    const top: number = DISH_HEIGHT + height;
    body.push(placed(new CylinderGeometry(radius, radius * 1.05, height, 10), [x, DISH_HEIGHT + height / 2, z], CANDLE_WAX_COLOR));
    // A drip run down the side, and the wick
    body.push(placed(new SphereGeometry(radius * 0.45, 6, 4), [x + radius * 0.8, top - height * 0.3, z], CANDLE_DRIP_COLOR));
    body.push(placed(new CylinderGeometry(0.006, 0.006, 0.03, 4), [x, top + 0.015, z], CANDLE_WICK_COLOR));
    // A teardrop of flame over the wick
    const flame = new SphereGeometry(0.022, 8, 6);
    flame.scale(1, 2.1, 1);
    flames.push(placed(flame, [x, top + 0.055, z], CANDLE_FLAME_COLOR));
  }
  return mergeGroups(merge(body, "candles"), merge(flames, "candle flames"), "candles");
}

/** The candles' materials, by geometry group: smooth wax and brass, and the self-lit flames. */
export function createCandlesMaterial(): MeshStandardMaterial[] {
  const materials: MeshStandardMaterial[] = [];
  materials[CANDLES_BODY_GROUP] = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  materials[CANDLES_FLAME_GROUP] = new MeshStandardMaterial({
    vertexColors: true,
    emissive: new Color(CANDLE_GLOW_COLOR),
    emissiveIntensity: CANDLE_FLAME_EMISSIVE_INTENSITY,
    roughness: 1,
  });
  return materials;
}
