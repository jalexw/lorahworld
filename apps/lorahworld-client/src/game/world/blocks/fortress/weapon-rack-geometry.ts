// weapon-rack-geometry.ts
//
// The weapon rack (`weapon_rack` shape): an oak rack against the back of
// its cell (-z), facing south (+z) before its facing turns it — two
// uprights on feet, a rail across the top and a trough at the foot — with
// a spear, a sword stood hilt-up and an axe resting in it. Vertex-coloured
// boxes and a cone merged into one geometry, inside the cell on its floor.
// Pure.

import { ConeGeometry, type BufferGeometry } from "three";
import { box, merge, placed } from "../cottage-decor/decor-parts";

export const RACK_OAK_COLOR = "#8E6038";
export const RACK_OAK_DARK_COLOR = "#6A4628";
export const RACK_HAFT_COLOR = "#7A5434";
export const RACK_STEEL_COLOR = "#B4BAC4";
export const RACK_BRASS_COLOR = "#C8A448";
export const RACK_GRIP_COLOR = "#4E3424";

/** Where the weapons stand, a little in front of the rack's rail. */
const Z0 = -0.31;
const Z1 = -0.27;

export function createWeaponRackGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (const x of [-0.38, 0.38]) {
    parts.push(
      box([x - 0.035, 0.04, -0.43], [x + 0.035, 0.8, -0.36], RACK_OAK_COLOR),
      box([x - 0.04, 0, -0.44], [x + 0.04, 0.04, -0.1], RACK_OAK_DARK_COLOR),
    );
  }
  parts.push(
    // The rail the weapons lean on and the trough their feet stand in
    box([-0.42, 0.66, -0.43], [0.42, 0.72, -0.33], RACK_OAK_COLOR),
    box([-0.42, 0.06, -0.42], [0.42, 0.11, -0.16], RACK_OAK_DARK_COLOR),
    box([-0.42, 0.11, -0.19], [0.42, 0.15, -0.16], RACK_OAK_COLOR),
    // The spear: its shaft, and its point
    box([-0.245, 0.11, Z0], [-0.205, 0.88, Z1], RACK_HAFT_COLOR),
    // The sword, hilt up: its blade, crossguard, grip and pommel
    box([-0.005, 0.11, -0.3], [0.045, 0.62, -0.28], RACK_STEEL_COLOR),
    box([-0.06, 0.62, Z0], [0.1, 0.65, Z1], RACK_BRASS_COLOR),
    box([0.008, 0.65, -0.305], [0.032, 0.75, -0.285], RACK_GRIP_COLOR),
    box([0.0, 0.75, Z0], [0.04, 0.78, Z1], RACK_BRASS_COLOR),
    // The axe: its haft, its head and the spike behind it
    box([0.22, 0.11, Z0], [0.26, 0.86, Z1], RACK_HAFT_COLOR),
    box([0.26, 0.71, -0.305], [0.36, 0.84, -0.275], RACK_STEEL_COLOR),
    box([0.18, 0.76, -0.3], [0.22, 0.8, -0.28], RACK_STEEL_COLOR),
  );
  const point = new ConeGeometry(0.035, 0.1, 4);
  point.rotateY(Math.PI / 4);
  parts.push(placed(point, [-0.225, 0.93, (Z0 + Z1) / 2], RACK_STEEL_COLOR));
  return merge(parts, "weapon rack");
}
