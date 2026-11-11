// armor-stand-geometry.ts
//
// The suit of armour (`armor_stand` shape): a knight's harness of iron
// plate on an oak stand, facing south (+z) before its facing turns it —
// sabatons, greaves, knee cops and cuisses, a skirt of plate, the
// breastplate under an azure tabard bearing the banners' gold crown,
// pauldrons and arms hanging at its sides ending in gauntlets, a gorget,
// and a great helm with a dark visor slit and a red plume. Authored inside
// its cell on its floor and drawn at the type's display scale (a knight's
// height). Vertex-coloured boxes merged into one geometry. Pure.

import type { BufferGeometry } from "three";
import { box, merge } from "../cottage-decor/decor-parts";

export const ARMOR_STEEL_COLOR = "#A6AEB8";
export const ARMOR_STEEL_SHADOW_COLOR = "#7A808A";
export const ARMOR_VISOR_COLOR = "#1E1E24";
export const ARMOR_TABARD_COLOR = "#42628E";
export const ARMOR_GOLD_COLOR = "#C8A040";
export const ARMOR_PLUME_COLOR = "#A8302C";
export const ARMOR_STAND_COLOR = "#5A3C26";

export function createArmorStandGeometry(): BufferGeometry {
  const steel = ARMOR_STEEL_COLOR;
  const shadow = ARMOR_STEEL_SHADOW_COLOR;
  const parts: BufferGeometry[] = [
    // The stand: a plinth, and a post behind the harness
    box([-0.22, 0, -0.18], [0.22, 0.05, 0.18], ARMOR_STAND_COLOR),
    box([-0.025, 0.05, -0.1], [0.025, 0.6, -0.05], ARMOR_STAND_COLOR),
    // The skirt of plate, the breastplate, the gorget
    box([-0.13, 0.43, -0.07], [0.13, 0.52, 0.075], shadow),
    box([-0.13, 0.5, -0.08], [0.13, 0.72, 0.08], steel),
    box([-0.07, 0.72, -0.055], [0.07, 0.77, 0.055], shadow),
    // The tabard over it, the crown on its breast
    box([-0.085, 0.3, 0.08], [0.085, 0.68, 0.092], ARMOR_TABARD_COLOR),
    box([-0.035, 0.55, 0.092], [0.035, 0.6, 0.098], ARMOR_GOLD_COLOR),
    // The great helm, its visor slit, its crest and plume
    box([-0.075, 0.77, -0.08], [0.075, 0.92, 0.08], steel),
    box([-0.06, 0.835, 0.08], [0.06, 0.855, 0.086], ARMOR_VISOR_COLOR),
    box([-0.012, 0.92, -0.07], [0.012, 0.94, 0.07], shadow),
    box([-0.02, 0.92, -0.06], [0.02, 0.99, 0.02], ARMOR_PLUME_COLOR),
  ];
  for (const side of [-1, 1] as const) {
    const x = (inner: number, outer: number): [number, number] =>
      side < 0 ? [-outer, -inner] : [inner, outer];
    const [shoulderIn, shoulderOut] = x(0.12, 0.21);
    const [armIn, armOut] = x(0.15, 0.205);
    const [legIn, legOut] = x(0.025, 0.115);
    parts.push(
      // A pauldron, the arm hanging from it, and the gauntlet at its end
      box([shoulderIn, 0.64, -0.075], [shoulderOut, 0.73, 0.075], steel),
      box([armIn, 0.42, -0.04], [armOut, 0.64, 0.04], shadow),
      box([armIn - side * 0.003, 0.36, -0.035], [armOut + side * 0.003, 0.42, 0.045], shadow),
      // A leg: the sabaton, the greave, the knee cop and the cuisse
      box([legIn, 0.05, -0.04], [legOut, 0.09, 0.08], shadow),
      box([legIn + 0.005, 0.09, -0.04], [legOut - 0.005, 0.3, 0.04], steel),
      box([legIn, 0.28, -0.03], [legOut, 0.33, 0.05], steel),
      box([legIn, 0.33, -0.045], [legOut, 0.47, 0.045], steel),
    );
  }
  return merge(parts, "suit of armour");
}
