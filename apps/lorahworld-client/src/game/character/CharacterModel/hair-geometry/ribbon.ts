import { BufferAttribute, BufferGeometry, Vector3 } from "three";

/**
 * One lock of hair as drawn: a flattened, tapering tube down a polyline —
 * wide across the flow and thin through it, its edges bent in toward the
 * head so neighbouring locks lie on each other like shingles. The ribbon
 * carries a grey `color` attribute (see `shade.ts`) the hair material
 * multiplies its colour by: the underside and edges darker than the top,
 * which is what draws the groove between two locks.
 */
export interface HairRibbonSample {
  /** The lock's centre line. */
  readonly point: Vector3;
  /** Which way is "away from the head" here (need not be unit or square to the flow). */
  readonly outward: Vector3;
  /** Full width across the flow. */
  readonly width: number;
  /** Full thickness through the lock. */
  readonly thickness: number;
  /** Grey the top of the lock is shaded here (1 = the hair's own colour). */
  readonly shade: number;
}

/** Sides round each ring of a ribbon. */
const RADIAL: number = 6;
/** How far a ribbon's edges bend in toward the head, as a share of its width. */
const EDGE_BEND: number = 0.12;
/** How much darker the underside of a lock is than its top. */
const UNDERSIDE_SHADE: number = 0.72;

function tangentAt(samples: readonly HairRibbonSample[], index: number): Vector3 {
  const previous = samples[Math.max(0, index - 1)]!.point;
  const next = samples[Math.min(samples.length - 1, index + 1)]!.point;
  const tangent = next.clone().sub(previous);
  return tangent.lengthSq() > 1e-12 ? tangent.normalize() : new Vector3(0, -1, 0);
}

/**
 * Build a ribbon through `samples` (root first), closed at both ends: the
 * root just behind its first ring, the tip just past its last.
 */
export function createHairRibbonGeometry(
  samples: readonly HairRibbonSample[],
): BufferGeometry {
  if (samples.length < 2) {
    throw new Error("A hair ribbon needs at least two samples!");
  }
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  function push(point: Vector3, shade: number): number {
    positions.push(point.x, point.y, point.z);
    colors.push(shade, shade, shade);
    return positions.length / 3 - 1;
  }

  const across = new Vector3();
  const normal = new Vector3();
  samples.forEach((sample: HairRibbonSample, index: number): void => {
    const tangent: Vector3 = tangentAt(samples, index);
    across.crossVectors(tangent, sample.outward);
    if (across.lengthSq() < 1e-10) {
      across.set(1, 0, 0);
    }
    across.normalize();
    normal.crossVectors(across, tangent).normalize();
    // Keep "normal" pointing away from the head whichever way the flow runs
    if (normal.dot(sample.outward) < 0) {
      normal.negate();
      across.negate();
    }
    const halfWidth: number = sample.width / 2;
    const halfThickness: number = sample.thickness / 2;
    for (let step = 0; step < RADIAL; step++) {
      const angle: number = (step / RADIAL) * Math.PI * 2;
      const cos: number = Math.cos(angle);
      const sin: number = Math.sin(angle);
      const bend: number = -EDGE_BEND * sample.width * cos * cos;
      const point: Vector3 = sample.point
        .clone()
        .addScaledVector(across, halfWidth * cos)
        .addScaledVector(normal, halfThickness * sin + bend);
      const topness: number = 0.5 + 0.5 * sin;
      push(point, sample.shade * (UNDERSIDE_SHADE + (1 - UNDERSIDE_SHADE) * topness));
    }
  });

  const rings: number = samples.length;
  for (let ring = 0; ring < rings - 1; ring++) {
    for (let step = 0; step < RADIAL; step++) {
      const a: number = ring * RADIAL + step;
      const b: number = ring * RADIAL + ((step + 1) % RADIAL);
      indices.push(a, a + RADIAL, b, b, a + RADIAL, b + RADIAL);
    }
  }

  // Close the root and the tip
  const first: HairRibbonSample = samples[0]!;
  const last: HairRibbonSample = samples[rings - 1]!;
  const root: number = push(
    first.point.clone().addScaledVector(tangentAt(samples, 0), -Math.min(first.width * 0.35, first.thickness * 1.5)),
    first.shade * UNDERSIDE_SHADE,
  );
  const tip: number = push(
    last.point.clone().addScaledVector(tangentAt(samples, rings - 1), last.width * 0.6),
    last.shade,
  );
  const lastRing: number = (rings - 1) * RADIAL;
  for (let step = 0; step < RADIAL; step++) {
    const next: number = (step + 1) % RADIAL;
    indices.push(root, step, next);
    indices.push(tip, lastRing + next, lastRing + step);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
