// sheep-fleece.ts
//
// The sheep's fleece as one vertex-coloured geometry: a woolly core
// ellipsoid crusted with round puffs of wool in interleaved rings along
// the body, the low ones on its flanks a shade deeper, merged so the whole
// fleece is a single draw call rather than a mesh per puff. Pure three.js
// geometry, unit tested; built once per fleece colour.

import { BufferGeometry, SphereGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paintGeometry } from "../blocks/paint-geometry";
import type { ISheepPalette } from "./animal-palettes";

/** Height of the fleece's centre above the sheep's feet. */
export const SHEEP_FLEECE_CENTER_Y = 0.62 as const satisfies number;
/** The core ellipsoid's semi-axes: half its width, height and length. */
export const SHEEP_FLEECE_SEMI_AXES = [0.28, 0.24, 0.4] as const satisfies readonly [
  number,
  number,
  number,
];
/** Each ring's place along the body, rump (-1) to chest (1). */
const RING_POSITIONS = [-0.78, -0.26, 0.26, 0.78] as const;
/** Angles round a ring from the top of the back, alternating between rings so puffs interleave. */
const RING_ANGLES_EVEN = [0, 50, -50, 100, -100] as const;
const RING_ANGLES_ODD = [25, -25, 75, -75, 125, -125] as const;
/** Puffs at least this far round from the top are low on the flanks: the deeper shade. */
const SHADED_FROM_DEGREES = 100;
const PUFF_RADIUS = 0.14;
/** The end rings, curving in toward the rump and chest, wear smaller puffs. */
const END_PUFF_RADIUS = 0.12;

/** One puff of wool: its centre, its radius and whether it wears the deeper shade. */
export interface ISheepFleecePuff {
  readonly position: readonly [x: number, y: number, z: number];
  readonly radius: number;
  readonly shaded: boolean;
}

/** Every puff on the fleece, mirror-symmetric about the sheep's spine. */
export function listSheepFleecePuffs(): ISheepFleecePuff[] {
  const [a, b, c] = SHEEP_FLEECE_SEMI_AXES;
  const puffs: ISheepFleecePuff[] = [];
  RING_POSITIONS.forEach((along, ring) => {
    // The ellipsoid's cross-section shrinks toward its ends
    const girth: number = Math.sqrt(1 - along * along);
    const radius: number = Math.abs(along) > 0.5 ? END_PUFF_RADIUS : PUFF_RADIUS;
    for (const degrees of ring % 2 === 0 ? RING_ANGLES_EVEN : RING_ANGLES_ODD) {
      const angle: number = (degrees * Math.PI) / 180;
      puffs.push({
        position: [
          a * girth * Math.sin(angle),
          SHEEP_FLEECE_CENTER_Y + b * girth * Math.cos(angle),
          c * along,
        ],
        radius,
        shaded: Math.abs(degrees) >= SHADED_FROM_DEGREES,
      });
    }
  });
  // A round puff capping the rump and another the chest
  for (const end of [-1, 1] as const) {
    puffs.push({
      position: [0, SHEEP_FLEECE_CENTER_Y + 0.02, c * end * 0.92],
      radius: END_PUFF_RADIUS,
      shaded: false,
    });
  }
  return puffs;
}

/** The whole fleece in a palette, standing on the sheep's feet at the origin. */
export function createSheepFleeceGeometry(palette: ISheepPalette): BufferGeometry {
  const [a, b, c] = SHEEP_FLEECE_SEMI_AXES;
  const core = new SphereGeometry(1, 16, 12);
  core.scale(a, b, c);
  core.translate(0, SHEEP_FLEECE_CENTER_Y, 0);
  const parts: BufferGeometry[] = [paintGeometry(core, palette.wool)];
  for (const puff of listSheepFleecePuffs()) {
    const piece = new SphereGeometry(puff.radius, 10, 8);
    piece.translate(...puff.position);
    parts.push(paintGeometry(piece, puff.shaded ? palette.woolShade : palette.wool));
  }
  const merged = mergeGeometries(parts, false);
  if (!merged) {
    throw new Error("Failed to merge sheep fleece geometries");
  }
  parts.forEach((part) => part.dispose());
  merged.computeBoundingSphere();
  return merged;
}

const fleeceGeometries = new Map<ISheepPalette, BufferGeometry>();

/**
 * The fleece in a palette, built once per colour and shared by every sheep
 * wearing it (like the turkey's tail fan, never disposed).
 */
export function getSheepFleeceGeometry(palette: ISheepPalette): BufferGeometry {
  let geometry = fleeceGeometries.get(palette);
  if (!geometry) {
    geometry = createSheepFleeceGeometry(palette);
    fleeceGeometries.set(palette, geometry);
  }
  return geometry;
}
