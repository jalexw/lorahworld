import { BufferAttribute, BufferGeometry } from "three";
import { HEAD_RADIUS } from "../hair-geometry";
import { HEAD_FEATURES_TOP_Y } from "./head-field";
import { featuresAlongRay, sampleFeatures, type FeaturedField } from "./head-features";
import { fieldNormal, findSurfaceRadius, HEAD_FIELD_MAX_RADIUS } from "./head-surface";
import type { DistanceField } from "./sdf";

/** Rings from the crown to the bottom of the head, and segments around it. */
export const HEAD_MESH_RINGS: number = 64;
export const HEAD_MESH_SEGMENTS: number = 96;

/**
 * Where the mesh's vertices are packed: the face is small and detailed (a
 * nose, a chin) and the back of the head a plain sphere, so the grid is
 * spaced by a density that peaks on the face — around the polar angle of
 * the nose and mouth, and around azimuth 0.
 */
const FACE_POLAR_ANGLE: number = (100 * Math.PI) / 180;
const FACE_POLAR_SPREAD: number = 0.42;
const FACE_POLAR_DENSITY: number = 3;
const FACE_AZIMUTH_SPREAD: number = 0.5;
const FACE_AZIMUTH_DENSITY: number = 4;

/**
 * `count + 1` angles from `from` to `to`, spaced so a peak `density` times
 * the base density sits on `center` (a Gaussian bump `spread` wide): the
 * inverse of the density's cumulative integral, sampled evenly.
 */
export function createWarpedAngles(
  count: number,
  from: number,
  to: number,
  center: number,
  spread: number,
  density: number,
): number[] {
  const samples: number = count * 16;
  const cumulative: number[] = [0];
  for (let index = 1; index <= samples; index++) {
    const angle: number = from + ((index - 0.5) / samples) * (to - from);
    const offset: number = (angle - center) / spread;
    cumulative.push(cumulative[index - 1]! + 1 + density * Math.exp(-offset * offset));
  }
  const total: number = cumulative[samples]!;
  const angles: number[] = [];
  let sample: number = 0;
  for (let index = 0; index <= count; index++) {
    const target: number = (index / count) * total;
    while (sample < samples && cumulative[sample + 1]! < target) {
      sample++;
    }
    const low: number = cumulative[sample]!;
    const high: number = cumulative[Math.min(samples, sample + 1)]!;
    const within: number = high > low ? (target - low) / (high - low) : 0;
    angles.push(from + ((sample + within) / samples) * (to - from));
  }
  angles[0] = from;
  angles[count] = to;
  return angles;
}

/** How far outside the neighbouring vertex's surface a ray's search starts. */
const NEIGHBOUR_SEARCH_MARGIN: number = 0.08;

const POLAR_ANGLES: readonly number[] = createWarpedAngles(
  HEAD_MESH_RINGS,
  0,
  Math.PI,
  FACE_POLAR_ANGLE,
  FACE_POLAR_SPREAD,
  FACE_POLAR_DENSITY,
);
const AZIMUTHS: readonly number[] = createWarpedAngles(
  HEAD_MESH_SEGMENTS,
  -Math.PI,
  Math.PI,
  0,
  FACE_AZIMUTH_SPREAD,
  FACE_AZIMUTH_DENSITY,
);

/**
 * Mesh a head field: a latitude/longitude grid of directions out of the
 * head's centre (azimuth 0 is the face, so the grid's seam runs down the
 * back of the head; packed tighter over the face), each vertex placed
 * where its ray leaves the head. The
 * normals are the field's gradient rather than averaged face normals, so the
 * surface shades smoothly across the seam and the poles.
 */
export function createHeadGeometry(head: FeaturedField): BufferGeometry {
  const { base, features } = head;
  const along = new Int32Array(features.length);
  let alongCount: number = 0;
  // The head's field, reduced to the features reaching the current ray
  const field: DistanceField = (x, y, z) =>
    sampleFeatures(base, features, along, alongCount, x, y, z);

  const columns: number = HEAD_MESH_SEGMENTS + 1;
  const vertexCount: number = (HEAD_MESH_RINGS + 1) * columns;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);

  for (let ring = 0; ring <= HEAD_MESH_RINGS; ring++) {
    const theta: number = POLAR_ANGLES[ring]!;
    // Neighbouring vertices lie close together, so each ray's search
    // starts a little outside the last one's surface rather than at the
    // head's full reach
    let previousRadius: number = HEAD_FIELD_MAX_RADIUS;
    const sinTheta: number = Math.sin(theta);
    const cosTheta: number = Math.cos(theta);
    for (let segment = 0; segment <= HEAD_MESH_SEGMENTS; segment++) {
      const phi: number = AZIMUTHS[segment]!;
      const dx: number = sinTheta * Math.sin(phi);
      const dy: number = cosTheta;
      const dz: number = sinTheta * Math.cos(phi);
      const index: number = ring * columns + segment;
      // Above every feature the head is the plain cranium sphere, so the
      // crown (a third of the mesh) needs no searching
      const onCranium: boolean = dy * HEAD_RADIUS > HEAD_FEATURES_TOP_Y;
      alongCount = onCranium ? 0 : featuresAlongRay(features, dx, dy, dz, along);
      const radius: number = onCranium
        ? HEAD_RADIUS
        : findSurfaceRadius(
            field,
            dx,
            dy,
            dz,
            Math.min(HEAD_FIELD_MAX_RADIUS, previousRadius + NEIGHBOUR_SEARCH_MARGIN),
          );
      previousRadius = radius;
      const x: number = dx * radius;
      const y: number = dy * radius;
      const z: number = dz * radius;
      positions[index * 3] = x;
      positions[index * 3 + 1] = y;
      positions[index * 3 + 2] = z;
      const normal: readonly number[] = onCranium
        ? [dx, dy, dz]
        : fieldNormal(field, x, y, z);
      normals[index * 3] = normal[0]!;
      normals[index * 3 + 1] = normal[1]!;
      normals[index * 3 + 2] = normal[2]!;
    }
  }

  const indices: number[] = [];
  for (let ring = 0; ring < HEAD_MESH_RINGS; ring++) {
    for (let segment = 0; segment < HEAD_MESH_SEGMENTS; segment++) {
      const a: number = ring * columns + segment;
      const b: number = a + columns;
      const c: number = b + 1;
      const d: number = a + 1;
      // Skip the degenerate triangles at the poles
      if (ring !== 0) {
        indices.push(a, b, d);
      }
      if (ring !== HEAD_MESH_RINGS - 1) {
        indices.push(b, c, d);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}
