// nest-block-appearance.ts
//
// The bird's nest (shape `nest`): a shallow bowl of woven twigs — a lathe
// turned from the bowl's profile, painted in bands of light and dark twig
// so it reads as woven, lined with moss inside — with loose sticks lying
// round its rim and a couple poking out past it. One vertex-coloured
// geometry standing on the cell floor, well inside the cell, drawn with
// the same flat-shaded vertex-colour material as the bushes (so the shader
// warm-up's bush program already covers it). `block-appearance.ts`
// delegates to it.

import {
  BoxGeometry,
  BufferGeometry,
  Color,
  LatheGeometry,
  MeshStandardMaterial,
  Vector2,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paintGeometryWith } from "./paint-geometry";

export const NEST_TWIG_DARK_COLOR = "#5a3d22" as const satisfies string;
export const NEST_TWIG_LIGHT_COLOR = "#8a643c" as const satisfies string;
export const NEST_STRAW_COLOR = "#b4925a" as const satisfies string;
export const NEST_MOSS_COLOR = "#5f7a36" as const satisfies string;

/** The bowl's rim: how far out and how high it reaches. */
export const NEST_RIM_RADIUS = 0.37 as const satisfies number;
export const NEST_RIM_HEIGHT = 0.25 as const satisfies number;

/**
 * The bowl's profile (radius, height), from the middle of its underside
 * out and up the outer wall, over the rim and down the inner wall to the
 * middle of its hollow — one surface, outside out and the hollow facing up.
 */
const NEST_PROFILE: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.15, 0],
  [0.27, 0.06],
  [0.35, 0.15],
  [NEST_RIM_RADIUS, 0.22],
  [0.34, NEST_RIM_HEIGHT],
  [0.28, 0.21],
  [0.2, 0.14],
  [0.1, 0.11],
  [0, 0.1],
];

/** Segments round the lathe: few, so the flat shading reads as a hand-woven bowl. */
const NEST_SEGMENTS = 9;

/** The sticks lying round the rim (angle round it, tilt, length) and poking out past it. */
const NEST_RIM_STICKS: readonly { angle: number; tilt: number; length: number; height: number }[] = [
  { angle: 0.3, tilt: 0.25, length: 0.36, height: 0.2 },
  { angle: 1.25, tilt: -0.2, length: 0.32, height: 0.22 },
  { angle: 2.2, tilt: 0.3, length: 0.38, height: 0.19 },
  { angle: 3.1, tilt: -0.15, length: 0.3, height: 0.23 },
  { angle: 4.0, tilt: 0.2, length: 0.36, height: 0.2 },
  { angle: 5.05, tilt: -0.3, length: 0.34, height: 0.21 },
];
const NEST_POKING_STICKS: readonly { angle: number; rise: number }[] = [
  { angle: 0.9, rise: 0.12 },
  { angle: 3.7, rise: -0.08 },
];
const NEST_STICK_THICKNESS = 0.028;

/** Which of the bowl's colours a point on it takes: moss in the hollow, woven twig bands outside. */
export function nestBowlColorAt(x: number, y: number, z: number): string {
  const radius: number = Math.hypot(x, z);
  if (y > 0.08 && y < 0.2 && radius < 0.27) {
    return NEST_MOSS_COLOR;
  }
  if (y >= 0.22) {
    return NEST_STRAW_COLOR;
  }
  // Bands that wind round the bowl as they climb: a weave of light and dark twigs
  const angle: number = Math.atan2(z, x);
  const band: number = Math.floor(angle * (7 / (2 * Math.PI)) + y * 18);
  return (band & 1) === 0 ? NEST_TWIG_DARK_COLOR : NEST_TWIG_LIGHT_COLOR;
}

function painted(geometry: BufferGeometry, colorAt: (x: number, y: number, z: number) => string): BufferGeometry {
  const color = new Color();
  return paintGeometryWith(geometry, (x, y, z) => {
    color.set(colorAt(x, y, z));
    return [color.r, color.g, color.b];
  });
}

function stick(length: number): BufferGeometry {
  // Non-indexed like the lathe, so the parts merge
  return new BoxGeometry(NEST_STICK_THICKNESS, NEST_STICK_THICKNESS, length).toNonIndexed();
}

/** The nest: the woven bowl and its sticks in one vertex-coloured geometry. */
export function createNestGeometry(): BufferGeometry {
  const bowl = new LatheGeometry(
    NEST_PROFILE.map(([radius, height]) => new Vector2(radius, height)),
    NEST_SEGMENTS,
  ).toNonIndexed();
  bowl.deleteAttribute("uv");
  const parts: BufferGeometry[] = [painted(bowl, nestBowlColorAt)];
  for (const { angle, tilt, length, height } of NEST_RIM_STICKS) {
    // Lying along the rim (tangent to it), tipped a little up or down
    const piece = stick(length);
    piece.rotateX(tilt);
    piece.translate(0.32, height, 0);
    piece.rotateY(angle);
    piece.deleteAttribute("uv");
    parts.push(painted(piece, () => (angle > 3 ? NEST_TWIG_DARK_COLOR : NEST_TWIG_LIGHT_COLOR)));
  }
  for (const { angle, rise } of NEST_POKING_STICKS) {
    // Poking out of the weave, past the rim
    const piece = stick(0.24);
    piece.rotateY(Math.PI / 2);
    piece.rotateZ(rise);
    piece.translate(0.34, 0.16, 0);
    piece.rotateY(angle);
    piece.deleteAttribute("uv");
    parts.push(painted(piece, () => NEST_TWIG_DARK_COLOR));
  }
  const merged = mergeGeometries(parts, false);
  if (!merged) {
    throw new Error("Failed to merge nest geometries");
  }
  parts.forEach((part) => part.dispose());
  merged.computeVertexNormals();
  merged.computeBoundingSphere();
  return merged;
}

/** A fresh nest material: the bushes' flat-shaded vertex colours, matte. */
export function createNestMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    flatShading: true,
  });
}
