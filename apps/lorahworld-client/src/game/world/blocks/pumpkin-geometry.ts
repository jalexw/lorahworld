// pumpkin-geometry.ts
//
// The pumpkin block's shape: a squat, ribbed pumpkin sitting on the cell
// floor, a woody stem rising from the dimple on top and a leaf lying
// beside it — vertex-coloured (the rind darkening into the grooves between
// the ribs) and merged into one geometry, so an instanced mesh draws a
// whole pumpkin patch in one call. Pure three.js geometry, unit tested.

import {
  BufferGeometry,
  Color,
  CylinderGeometry,
  IcosahedronGeometry,
  SphereGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  PUMPKIN_GROOVE_COLOR,
  PUMPKIN_LEAF_COLOR,
  PUMPKIN_RIND_COLOR,
  PUMPKIN_STEM_COLOR,
} from "./block-colors";
import { paintGeometry, paintGeometryWith } from "./paint-geometry";

/** Horizontal radius of the pumpkin across its ribs. */
export const PUMPKIN_RADIUS = 0.34 as const satisfies number;
/** Its height as a fraction of its width: pumpkins are squat. */
export const PUMPKIN_SQUASH = 0.72 as const satisfies number;
/** How many ribs run from the stem to the base. */
export const PUMPKIN_RIBS = 8 as const satisfies number;
/** How far (a fraction of the radius) the grooves between the ribs sink in. */
export const PUMPKIN_GROOVE_DEPTH = 0.1 as const satisfies number;
/** How far (a fraction of the radius) the top sinks around the stem. */
const PUMPKIN_DIMPLE = 0.06;
/** The base is sliced flat this far up the body (a fraction of its half height). */
const PUMPKIN_BASE_FLATTEN = 0.1;

const STEM_HEIGHT = 0.14;
const STEM_TILT = 0.28;

/** How deep in a groove a point at this angle round the pumpkin sits: 1 in a groove, 0 on a rib. */
export function pumpkinGrooveAt(theta: number): number {
  return (1 + Math.cos(PUMPKIN_RIBS * theta)) / 2;
}

/** How far above the floor the base of the stem stands: the top of the dimple. */
function pumpkinTopY(): number {
  const half_height = PUMPKIN_RADIUS * PUMPKIN_SQUASH;
  return half_height * (1 - PUMPKIN_BASE_FLATTEN) + half_height - PUMPKIN_DIMPLE * PUMPKIN_RADIUS;
}

/**
 * The body: a sphere squashed into a squat ball, its sides pressed into
 * ribs, its top dimpled round the stem and its base sliced flat to sit on
 * the floor; painted orange, darker down in the grooves.
 */
function createPumpkinBody(): BufferGeometry {
  const body = new SphereGeometry(PUMPKIN_RADIUS, 32, 16);
  const positions = body.getAttribute("position");
  const half_height = PUMPKIN_RADIUS * PUMPKIN_SQUASH;
  const floor = half_height * (1 - PUMPKIN_BASE_FLATTEN);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const radial = 1 - PUMPKIN_GROOVE_DEPTH * pumpkinGrooveAt(Math.atan2(z, x));
    const out_from_axis = Math.min(1, Math.hypot(x, z) / PUMPKIN_RADIUS);
    const up = y / PUMPKIN_RADIUS;
    let height = up * half_height;
    if (up > 0) {
      height -= PUMPKIN_DIMPLE * PUMPKIN_RADIUS * up * (1 - out_from_axis) ** 2;
    }
    positions.setXYZ(i, x * radial, Math.max(height, -floor) + floor, z * radial);
  }
  body.computeVertexNormals();
  const rind = new Color(PUMPKIN_RIND_COLOR);
  const groove = new Color(PUMPKIN_GROOVE_COLOR);
  const shade = new Color();
  return paintGeometryWith(body.toNonIndexed(), (x, _y, z) => {
    shade.copy(rind).lerp(groove, pumpkinGrooveAt(Math.atan2(z, x)) ** 2 * 0.85);
    return [shade.r, shade.g, shade.b];
  });
}

/** The stem: a short, tapering, slightly leaning stalk rising from the dimple. */
function createPumpkinStem(): BufferGeometry {
  const stem = new CylinderGeometry(0.03, 0.045, STEM_HEIGHT, 7).toNonIndexed();
  // Rooted a little into the dimple, leaning off true
  stem.translate(0, STEM_HEIGHT / 2 - 0.02, 0);
  stem.rotateZ(STEM_TILT);
  stem.translate(0, pumpkinTopY(), 0);
  return paintGeometry(stem, PUMPKIN_STEM_COLOR);
}

/** A leaf lying on the pumpkin's shoulder beside the stem. */
function createPumpkinLeaf(): BufferGeometry {
  const leaf = new IcosahedronGeometry(0.085, 0);
  leaf.scale(1, 0.22, 0.62);
  leaf.rotateY(0.6);
  leaf.rotateZ(-0.3);
  leaf.translate(-0.1, pumpkinTopY() + 0.01, 0.05);
  return paintGeometry(leaf, PUMPKIN_LEAF_COLOR);
}

/**
 * The whole pumpkin, standing on the origin plane inside the unit cell
 * footprint (the body is PUMPKIN_RADIUS across its ribs).
 */
export function createPumpkinGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [createPumpkinBody(), createPumpkinStem(), createPumpkinLeaf()];
  const merged = mergeGeometries(parts, false);
  if (!merged) {
    throw new Error("Failed to merge pumpkin geometries");
  }
  parts.forEach((part) => part.dispose());
  merged.computeBoundingSphere();
  return merged;
}
