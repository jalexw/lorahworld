// bee-appearance.ts
//
// What a bee looks like: a striped yellow body and two pale wings, merged
// into one vertex-coloured geometry at its real size so one instanced draw
// carries every bee. The body points along +z (the flight heading).
//
// The material is deliberately an opaque, flat-shaded, vertex-coloured
// `MeshStandardMaterial` with no maps — the same shader program as the
// bushes' instanced meshes, which the load-time shader warm-up already
// compiles — so the first bee on screen never stalls a frame compiling one
// (see the `client-performance` skill). That is also why the wings are
// thin closed lumps in a pale colour rather than truly translucent planes:
// transparency or double-sided faces would each be a new program.

import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** The body's half-extents: 0.08 long (z), a little narrower than it is tall. */
export const BEE_BODY_HALF_LENGTH = 0.04 as const satisfies number;
export const BEE_BODY_HALF_WIDTH = 0.024 as const satisfies number;
export const BEE_BODY_HALF_HEIGHT = 0.022 as const satisfies number;

export const BEE_BODY_COLOR = "#f2b62a" as const satisfies string;
export const BEE_STRIPE_COLOR = "#2b2118" as const satisfies string;
export const BEE_WING_COLOR = "#e4f0f8" as const satisfies string;
/** A faint warm glow, so bees still read against the dusk. */
export const BEE_EMISSIVE_COLOR = "#ffc640" as const satisfies string;
export const BEE_EMISSIVE_INTENSITY = 0.15 as const satisfies number;

/**
 * The dark bands along the body, as ranges of `t` from the tail (0) to the
 * head (1): the sting, two stripes round the abdomen and the head.
 */
const BEE_STRIPES: readonly (readonly [number, number])[] = [
  [0, 0.07],
  [0.25, 0.37],
  [0.5, 0.62],
  [0.82, 1],
];

/** Each wing: its half-extents, how far it sweeps back (radians) and where it sits (+x side). */
const BEE_WING = {
  half_extents: [0.03, 0.003, 0.016],
  sweep: 0.35,
  at: [0.026, 0.02, 0.006],
} as const;

/**
 * Colour every triangle of a (non-indexed) geometry with the colour
 * `colorOf` picks from its centroid, so bands stay crisp instead of
 * blending across faces.
 */
function paintFaces(
  geometry: BufferGeometry,
  colorOf: (x: number, y: number, z: number) => string,
): BufferGeometry {
  const position = geometry.getAttribute("position");
  const colors = new Float32Array(position.count * 3);
  const color = new Color();
  for (let i = 0; i < position.count; i += 3) {
    color.set(
      colorOf(
        (position.getX(i) + position.getX(i + 1) + position.getX(i + 2)) / 3,
        (position.getY(i) + position.getY(i + 1) + position.getY(i + 2)) / 3,
        (position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2)) / 3,
      ),
    );
    for (let v = i; v < i + 3; v++) {
      colors[v * 3] = color.r;
      colors[v * 3 + 1] = color.g;
      colors[v * 3 + 2] = color.b;
    }
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}

/** Whether a point `t` (tail 0 to head 1) along the body falls in a dark band. */
export function isBeeStripe(t: number): boolean {
  return BEE_STRIPES.some(([from, to]) => t >= from && t <= to);
}

function createBodyGeometry(): BufferGeometry {
  const body = new SphereGeometry(1, 10, 12).toNonIndexed();
  // Poles along z, then stretch into the body's ellipsoid
  body.rotateX(Math.PI / 2);
  body.scale(BEE_BODY_HALF_WIDTH, BEE_BODY_HALF_HEIGHT, BEE_BODY_HALF_LENGTH);
  return paintFaces(body, (_x, _y, z) =>
    isBeeStripe((z / BEE_BODY_HALF_LENGTH + 1) / 2) ? BEE_STRIPE_COLOR : BEE_BODY_COLOR,
  );
}

function createWingGeometry(side: 1 | -1): BufferGeometry {
  const wing = new SphereGeometry(1, 8, 4).toNonIndexed();
  const [hx, hy, hz] = BEE_WING.half_extents;
  wing.scale(hx, hy, hz);
  // Swept back towards the tail on either side
  wing.rotateY(side * BEE_WING.sweep);
  wing.translate(side * BEE_WING.at[0], BEE_WING.at[1], BEE_WING.at[2]);
  return paintFaces(wing, () => BEE_WING_COLOR);
}

let beeGeometry: BufferGeometry | null = null;

/** The shared bee geometry (built once): body and both wings in one buffer. */
export function getBeeGeometry(): BufferGeometry {
  if (!beeGeometry) {
    const parts: BufferGeometry[] = [
      createBodyGeometry(),
      createWingGeometry(1),
      createWingGeometry(-1),
    ];
    const merged = mergeGeometries(parts, false);
    if (!merged) {
      throw new Error("Failed to merge bee geometries");
    }
    parts.forEach((part) => part.dispose());
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    beeGeometry = merged;
  }
  return beeGeometry;
}

/** A fresh bee material (the caller disposes it). */
export function createBeeMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.7,
    emissive: new Color(BEE_EMISSIVE_COLOR),
    emissiveIntensity: BEE_EMISSIVE_INTENSITY,
  });
}
