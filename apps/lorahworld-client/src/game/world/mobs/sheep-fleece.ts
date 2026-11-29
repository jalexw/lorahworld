// sheep-fleece.ts
//
// The sheep's fleece as one vertex-coloured geometry: a woolly core
// ellipsoid crusted with round puffs of wool in interleaved rings along
// the body, the low ones on its flanks a shade deeper, merged so the whole
// fleece is a single draw call rather than a mesh per puff — and the coat
// of a sheep freshly shorn (`shorn` on its `mobStateUpdated`): a slimmer
// barrel close-cropped to a tight stubble of little bumps in the fleece's
// colour, with one comical pompom of wool left on its rump. Pure three.js
// geometry, unit tested; each built once per fleece colour.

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

/** Height of a shorn sheep's barrel above its feet: it sits lower without its wool. */
export const SHEEP_SHORN_COAT_CENTER_Y = 0.58 as const satisfies number;
/** The shorn barrel's semi-axes: much slimmer than the fleece's. */
export const SHEEP_SHORN_COAT_SEMI_AXES = [0.22, 0.19, 0.34] as const satisfies readonly [
  number,
  number,
  number,
];
/** Each ring of stubble's place along the barrel, rump (-1) to chest (1). */
const STUBBLE_RING_POSITIONS = [-0.84, -0.56, -0.28, 0, 0.28, 0.56, 0.84] as const;
/** Degrees between the bumps round a ring; odd rings are offset by half of it. */
const STUBBLE_ANGLE_STEP = 30;
/** The furthest round from the top of the back the stubble reaches (the belly is bare of bumps). */
const STUBBLE_MAX_DEGREES = 160;
const STUBBLE_RADIUS = 0.032;
/** The tuft of wool the shears missed, on the rump. */
export const SHEEP_SHORN_TAIL_TUFT_RADIUS = 0.07 as const satisfies number;

/** Every bump of stubble on a shorn coat, sitting half out of its surface. */
export function listSheepShornStubble(): ISheepFleecePuff[] {
  const [a, b, c] = SHEEP_SHORN_COAT_SEMI_AXES;
  const bumps: ISheepFleecePuff[] = [];
  STUBBLE_RING_POSITIONS.forEach((along, ring) => {
    const girth: number = Math.sqrt(1 - along * along);
    const start: number = ring % 2 === 0 ? 0 : STUBBLE_ANGLE_STEP / 2;
    const angles: number[] = [];
    for (let degrees = start; degrees <= STUBBLE_MAX_DEGREES; degrees += STUBBLE_ANGLE_STEP) {
      angles.push(degrees);
      if (degrees !== 0) {
        angles.push(-degrees);
      }
    }
    for (const degrees of angles) {
      const angle: number = (degrees * Math.PI) / 180;
      bumps.push({
        position: [
          a * girth * Math.sin(angle),
          SHEEP_SHORN_COAT_CENTER_Y + b * girth * Math.cos(angle),
          c * along,
        ],
        radius: STUBBLE_RADIUS,
        shaded: Math.abs(degrees) >= SHADED_FROM_DEGREES,
      });
    }
  });
  return bumps;
}

/** Where the missed tuft sits: on the rump, a little above the middle. */
export function sheepShornTailTuftPosition(): readonly [number, number, number] {
  const [, , c] = SHEEP_SHORN_COAT_SEMI_AXES;
  return [0, SHEEP_SHORN_COAT_CENTER_Y + 0.07, -c * 0.95];
}

/** A shorn sheep's coat in a palette, standing on its feet at the origin. */
export function createSheepShornCoatGeometry(palette: ISheepPalette): BufferGeometry {
  const [a, b, c] = SHEEP_SHORN_COAT_SEMI_AXES;
  const core = new SphereGeometry(1, 16, 12);
  core.scale(a, b, c);
  core.translate(0, SHEEP_SHORN_COAT_CENTER_Y, 0);
  const parts: BufferGeometry[] = [paintGeometry(core, palette.wool)];
  for (const bump of listSheepShornStubble()) {
    const piece = new SphereGeometry(bump.radius, 6, 4);
    piece.translate(...bump.position);
    parts.push(paintGeometry(piece, bump.shaded ? palette.woolShade : palette.wool));
  }
  const tuft = new SphereGeometry(SHEEP_SHORN_TAIL_TUFT_RADIUS, 10, 8);
  tuft.translate(...sheepShornTailTuftPosition());
  parts.push(paintGeometry(tuft, palette.wool));
  const merged = mergeGeometries(parts, false);
  if (!merged) {
    throw new Error("Failed to merge shorn sheep coat geometries");
  }
  parts.forEach((part) => part.dispose());
  merged.computeBoundingSphere();
  return merged;
}

const shornCoatGeometries = new Map<ISheepPalette, BufferGeometry>();

/** A shorn coat in a palette, built once per colour and shared (never disposed). */
export function getSheepShornCoatGeometry(palette: ISheepPalette): BufferGeometry {
  let geometry = shornCoatGeometries.get(palette);
  if (!geometry) {
    geometry = createSheepShornCoatGeometry(palette);
    shornCoatGeometries.set(palette, geometry);
  }
  return geometry;
}
