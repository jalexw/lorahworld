import {
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Building blocks for the hair styles in `hair-style-registry.ts`.
 *
 * Everything is authored in *head space*: the head is a sphere of radius
 * {@link HEAD_RADIUS} centred on the origin, +y is up and +z is the face.
 * Directions on the head are spherical: `theta` is the polar angle down from
 * straight up and `phi` the azimuth measured from the face toward the
 * character's right (+x).
 *
 * Every style is one merged geometry, so the builders below all return
 * indexed `BufferGeometry` with positions and normals only; `mergeHairParts`
 * stitches them into one.
 */

/** Radius of the head sphere the hair is fitted to (see `Head.tsx`). */
export const HEAD_RADIUS: number = 0.7;

/**
 * Radius of a plain fitted cap: a thin layer over the head. Styles with more
 * volume go outward from here.
 */
export const HAIR_CAP_RADIUS: number = 0.76;

/**
 * Inner radius of every shell — buried inside the head so the shell reads as
 * solid at its edge without a visible gap between hair and scalp.
 */
export const HAIR_INNER_RADIUS: number = 0.66;

export const UP = new Vector3(0, 1, 0);

export function degrees(value: number): number {
  return (value * Math.PI) / 180;
}

/**
 * Unit direction for a point on the head.
 *
 * `theta` is the polar angle down from straight up; `phi` is the azimuth
 * measured from the character's forward axis (+z, i.e. the face) toward +x.
 */
export function headDirection(theta: number, phi: number): Vector3 {
  const sinTheta: number = Math.sin(theta);
  return new Vector3(
    sinTheta * Math.sin(phi),
    Math.cos(theta),
    sinTheta * Math.cos(phi),
  );
}

/** `phi` wrapped into (-PI, PI]: negative toward the character's left. */
export function signedAngleFromFace(phi: number): number {
  return Math.atan2(Math.sin(phi), Math.cos(phi));
}

/** How far `phi` sits from the face, wrapped into [0, PI]. */
export function angleFromFace(phi: number): number {
  return Math.abs(signedAngleFromFace(phi));
}

/** A horizontal unit vector pointing away from the head's axis at `phi`. */
export function horizontalDirection(phi: number): Vector3 {
  return new Vector3(Math.sin(phi), 0, Math.cos(phi));
}

function smoothstep(t: number): number {
  const clamped: number = Math.min(1, Math.max(0, t));
  return clamped * clamped * (3 - 2 * clamped);
}

/** A `[x, value]` pair for {@link interpolateKeyframes}. */
export type Keyframe = readonly [x: number, value: number];

/**
 * Piecewise smooth interpolation through `keyframes` (sorted by x). Outside
 * the first and last keyframes the end values hold.
 */
export function interpolateKeyframes(
  x: number,
  keyframes: readonly Keyframe[],
): number {
  const first: Keyframe | undefined = keyframes[0];
  const last: Keyframe | undefined = keyframes[keyframes.length - 1];
  if (!first || !last) {
    throw new Error("interpolateKeyframes needs at least one keyframe!");
  }
  if (x <= first[0]) {
    return first[1];
  }
  if (x >= last[0]) {
    return last[1];
  }
  for (let index = 1; index < keyframes.length; index++) {
    const from: Keyframe = keyframes[index - 1] as Keyframe;
    const to: Keyframe = keyframes[index] as Keyframe;
    if (x <= to[0]) {
      const span: number = to[0] - from[0];
      const t: number = span > 0 ? (x - from[0]) / span : 1;
      return from[1] + (to[1] - from[1]) * smoothstep(t);
    }
  }
  return last[1];
}

/**
 * Where a style's hair ends, as the polar angle (down from the top of the
 * head) at which the shell stops for a given azimuth. Radians in, radians
 * out.
 */
export type Hairline = (phi: number) => number;

/**
 * A hairline that is mirror-symmetric about the face: `keyframes` map the
 * angle from the face (degrees, 0 = middle of the forehead, 180 = nape) to
 * the polar angle the hair reaches (degrees).
 */
export function createSymmetricHairline(
  keyframes: readonly Keyframe[],
): Hairline {
  return function hairline(phi: number): number {
    const fromFace: number = (angleFromFace(phi) * 180) / Math.PI;
    return degrees(interpolateKeyframes(fromFace, keyframes));
  };
}

/**
 * A hairline described around the whole head: `keyframes` map the *signed*
 * angle from the face (degrees, -180..180, negative = the character's left)
 * to the polar angle the hair reaches (degrees). Used for asymmetric styles
 * such as a fringe swept to one side.
 */
export function createAsymmetricHairline(
  keyframes: readonly Keyframe[],
): Hairline {
  return function hairline(phi: number): number {
    const fromFace: number = (signedAngleFromFace(phi) * 180) / Math.PI;
    return degrees(interpolateKeyframes(fromFace, keyframes));
  };
}

/**
 * The hairline of a plain haircut: a forehead, temples that step back and
 * down past the eyes, sides that end above the ears and a nape at the back.
 */
export const NATURAL_HAIRLINE: Hairline = createSymmetricHairline([
  [0, 52],
  [25, 54],
  [45, 70],
  [60, 90],
  [90, 98],
  [130, 108],
  [180, 116],
]);

/** Radius of the outside of a shell at a point on the head. */
export type ShellRadius = (theta: number, phi: number) => number;

export function constantRadius(radius: number): ShellRadius {
  return (): number => radius;
}

/**
 * A shell that is `base` thick at the sides and swells by `extraOnTop` toward
 * the crown, so a haircut has some volume on top without flaring at the
 * hairline.
 */
export function domedRadius(base: number, extraOnTop: number): ShellRadius {
  return (theta: number): number => {
    const cosTheta: number = Math.cos(theta);
    return base + extraOnTop * Math.max(0, cosTheta) * Math.max(0, cosTheta);
  };
}

type Grid = Vector3[][];

interface SolidSheetOptions {
  /**
   * The grid's last column meets its first (a shell all the way around the
   * head), so no side walls are needed.
   */
  wrapColumns?: boolean;
  /** Close the first row's edge with a wall between the outer and inner sheets. */
  closeStart?: boolean;
  /** Close the last row's edge with a wall between the outer and inner sheets. */
  closeEnd?: boolean;
}

/**
 * Build a solid slab from two sheets of points laid out on the same
 * `[row][column]` grid: the outer sheet (facing away from the head), the
 * inner sheet (facing back toward it, wound the other way) and walls joining
 * their open edges, so the slab has no visible open edge from any angle.
 *
 * The outer sheet is wound so that its normal is `(next row - here) ×
 * (next column - here)`: with rows going down the head and columns going
 * around it (increasing `phi`), that faces outward.
 */
function buildSolidSheet(
  outer: Grid,
  inner: Grid,
  { wrapColumns = false, closeStart = true, closeEnd = true }: SolidSheetOptions = {},
): BufferGeometry {
  const rows: number = outer.length;
  const columns: number = outer[0]?.length ?? 0;
  if (rows < 2 || columns < 2 || inner.length !== rows) {
    throw new Error("A solid sheet needs at least a 2x2 grid on both sheets!");
  }

  const positions: number[] = [];
  const indices: number[] = [];

  function push(point: Vector3): number {
    positions.push(point.x, point.y, point.z);
    return positions.length / 3 - 1;
  }

  const outerIndex: number[][] = outer.map((row) => row.map(push));
  const innerIndex: number[][] = inner.map((row) => row.map(push));

  function quad(a: number, b: number, c: number, d: number): void {
    // a—c
    // |  |
    // b—d
    indices.push(a, b, c, b, d, c);
  }

  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < columns - 1; j++) {
      const o = outerIndex;
      const n = innerIndex;
      quad(o[i]![j]!, o[i + 1]![j]!, o[i]![j + 1]!, o[i + 1]![j + 1]!);
      // The inner sheet faces the other way.
      quad(n[i]![j]!, n[i]![j + 1]!, n[i + 1]![j]!, n[i + 1]![j + 1]!);
    }
  }

  if (closeEnd) {
    const o = outerIndex[rows - 1]!;
    const n = innerIndex[rows - 1]!;
    for (let j = 0; j < columns - 1; j++) {
      quad(o[j]!, n[j]!, o[j + 1]!, n[j + 1]!);
    }
  }

  if (closeStart) {
    const o = outerIndex[0]!;
    const n = innerIndex[0]!;
    for (let j = 0; j < columns - 1; j++) {
      quad(o[j]!, o[j + 1]!, n[j]!, n[j + 1]!);
    }
  }

  if (!wrapColumns) {
    for (let i = 0; i < rows - 1; i++) {
      const oFirst = outerIndex[i]![0]!;
      const oFirstNext = outerIndex[i + 1]![0]!;
      const nFirst = innerIndex[i]![0]!;
      const nFirstNext = innerIndex[i + 1]![0]!;
      quad(oFirst, nFirst, oFirstNext, nFirstNext);

      const oLast = outerIndex[i]![columns - 1]!;
      const oLastNext = outerIndex[i + 1]![columns - 1]!;
      const nLast = innerIndex[i]![columns - 1]!;
      const nLastNext = innerIndex[i + 1]![columns - 1]!;
      quad(oLast, oLastNext, nLast, nLastNext);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(positions), 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export interface HairShellOptions {
  /** Outer radius of the shell, per point on the head. */
  radius: ShellRadius;
  /** Where the shell stops, per azimuth. */
  hairline: Hairline;
  /**
   * Restrict the shell to one arc of azimuths (radians, `from` < `to`), for
   * a strip rather than a full cap. Defaults to all the way around.
   */
  arc?: { from: number; to: number };
  /** Rows of quads from the crown to the hairline. */
  rows?: number;
  /** Columns of quads around the head. */
  columns?: number;
}

/**
 * A cap of hair over the head: a shell from the crown down to the `hairline`,
 * with a wall along its edge so the cut looks solid.
 */
export function createHairShellGeometry({
  radius,
  hairline,
  arc,
  rows = 12,
  columns = 36,
}: HairShellOptions): BufferGeometry {
  // A full cap starts (and seams) at the nape, where nobody looks closely.
  const from: number = arc?.from ?? Math.PI;
  const to: number = arc?.to ?? Math.PI * 3;
  const wrapColumns: boolean = arc === undefined;

  const outer: Grid = [];
  const inner: Grid = [];

  for (let i = 0; i <= rows; i++) {
    const outerRow: Vector3[] = [];
    const innerRow: Vector3[] = [];
    for (let j = 0; j <= columns; j++) {
      const phi: number = from + ((to - from) * j) / columns;
      const theta: number = (hairline(phi) * i) / rows;
      const direction: Vector3 = headDirection(theta, phi);
      outerRow.push(direction.clone().multiplyScalar(radius(theta, phi)));
      innerRow.push(direction.clone().multiplyScalar(HAIR_INNER_RADIUS));
    }
    outer.push(outerRow);
    inner.push(innerRow);
  }

  // The first row is the crown, where every column meets at one point: there
  // is no edge to close.
  return buildSolidSheet(outer, inner, { wrapColumns, closeStart: false });
}

export interface HairSkirtOptions {
  /**
   * The skirt hangs around the back of the head, from this angle away from
   * the face (radians) on one side round to the same angle on the other, so
   * the face stays clear.
   */
  fromFace: number;
  /** Where the skirt's top edge attaches (normally the shell's hairline). */
  topTheta: Hairline;
  /** Radius the top edge attaches at (normally the shell's radius there). */
  topRadius: number;
  /** Height of the bottom edge in head space, per azimuth. */
  bottomY: (phi: number) => number;
  /** Horizontal distance of the bottom edge from the head's axis, per azimuth. */
  bottomRadius: (phi: number) => number;
  /**
   * How far the skirt bows outward halfway down, so it drapes over the neck
   * rather than hanging as a straight cone.
   */
  bulge?: number;
  /** Thickness of the slab, inward from its outer face. */
  thickness?: number;
  rows?: number;
  columns?: number;
}

/**
 * Hair hanging from the hairline down around the sides and back of the head:
 * a curved slab whose top edge follows the shell's edge and whose bottom edge
 * is wherever the style's length puts it.
 */
export function createHairSkirtGeometry({
  fromFace,
  topTheta,
  topRadius,
  bottomY,
  bottomRadius,
  bulge = 0,
  thickness = 0.06,
  rows = 8,
  columns = 28,
}: HairSkirtOptions): BufferGeometry {
  const outer: Grid = [];
  const inner: Grid = [];
  const from: number = fromFace;
  const to: number = Math.PI * 2 - fromFace;

  for (let i = 0; i <= rows; i++) {
    const t: number = i / rows;
    const outerRow: Vector3[] = [];
    const innerRow: Vector3[] = [];
    for (let j = 0; j <= columns; j++) {
      const phi: number = from + ((to - from) * j) / columns;
      const top: Vector3 = headDirection(topTheta(phi), phi).multiplyScalar(
        topRadius,
      );
      const bottom: Vector3 = horizontalDirection(phi)
        .multiplyScalar(bottomRadius(phi))
        .setY(bottomY(phi));
      const point: Vector3 = top.lerp(bottom, t);
      const horizontal: number = Math.hypot(point.x, point.z);
      const swell: number = 1 + (bulge * Math.sin(Math.PI * t)) / horizontal;
      const outerPoint = new Vector3(
        point.x * swell,
        point.y,
        point.z * swell,
      );
      const outerHorizontal: number = Math.hypot(outerPoint.x, outerPoint.z);
      const inward: number = Math.max(
        0.2,
        (outerHorizontal - thickness) / outerHorizontal,
      );
      outerRow.push(outerPoint);
      innerRow.push(
        new Vector3(outerPoint.x * inward, outerPoint.y, outerPoint.z * inward),
      );
    }
    outer.push(outerRow);
    inner.push(innerRow);
  }

  return buildSolidSheet(outer, inner);
}

/**
 * A ring of evenly spaced points around the head at one polar angle. Points
 * that would fall over the face (closer to it than `frontalGap`) are skipped.
 */
export interface HairRing {
  /** Polar angle down from the top of the head, in radians. */
  theta: number;
  /** How many evenly spaced points to place around the ring. */
  count: number;
  /** Azimuth of the first point, so neighbouring rings can interleave. */
  phiOffset?: number;
  /**
   * Half-width of the bare arc kept in front of the face, in radians. Points
   * inside it are dropped so the hairline stops above the eyes.
   */
  frontalGap?: number;
}

export function forEachRingDirection(
  ring: HairRing,
  visit: (direction: Vector3, phi: number, index: number) => void,
): void {
  const step: number = (Math.PI * 2) / ring.count;
  const phiOffset: number = ring.phiOffset ?? 0;
  const frontalGap: number = ring.frontalGap ?? 0;

  for (let index = 0; index < ring.count; index++) {
    const phi: number = phiOffset + step * index;

    if (angleFromFace(phi) < frontalGap) {
      continue;
    }

    visit(headDirection(ring.theta, phi), phi, index);
  }
}

/** A round clump of hair (a curl, a bun, a bead of a ponytail). */
export function createHairClumpGeometry(
  center: Vector3,
  radius: number,
  detail: number = 8,
): BufferGeometry {
  return new SphereGeometry(radius, detail, Math.max(4, detail - 2)).translate(
    center.x,
    center.y,
    center.z,
  );
}

/**
 * A tapered cone of hair (a spike) rooted at `root`, pointing along
 * `direction` for `length`.
 */
export function createHairSpikeGeometry(
  root: Vector3,
  direction: Vector3,
  length: number,
  baseRadius: number,
): BufferGeometry {
  const unit: Vector3 = direction.clone().normalize();
  const center: Vector3 = root.clone().addScaledVector(unit, length / 2);
  const spike: BufferGeometry = new ConeGeometry(baseRadius, length, 7);
  // Cones point along +y, so rotate each one onto its direction.
  spike.applyQuaternion(new Quaternion().setFromUnitVectors(UP, unit));
  return spike.translate(center.x, center.y, center.z);
}

/**
 * A rounded strand of hair (a lock, a dreadlock, a tail segment) rooted at
 * `root`, running along `direction` for `length`, `rootRadius` thick at the
 * root and `tipRadius` at the tip.
 */
export function createHairStrandGeometry(
  root: Vector3,
  direction: Vector3,
  length: number,
  rootRadius: number,
  tipRadius: number,
): BufferGeometry {
  const unit: Vector3 = direction.clone().normalize();
  const center: Vector3 = root.clone().addScaledVector(unit, length / 2);
  // Cylinders run along +y from radiusBottom to radiusTop; the tip is +y.
  const strand: BufferGeometry = new CylinderGeometry(
    tipRadius,
    rootRadius,
    length,
    7,
    1,
    false,
  );
  strand.applyQuaternion(new Quaternion().setFromUnitVectors(UP, unit));
  const parts: BufferGeometry[] = [
    strand.translate(center.x, center.y, center.z),
    // Rounded tip so the strand does not end in a flat disc.
    createHairClumpGeometry(
      root.clone().addScaledVector(unit, length),
      tipRadius,
      6,
    ),
  ];
  return mergeHairParts(parts);
}

/**
 * A tail of hair following `points` (a Catmull-Rom spline through them),
 * built from overlapping beads that shrink from `rootRadius` to `tipRadius`.
 */
export function createHairTailGeometry(
  points: readonly Vector3[],
  rootRadius: number,
  tipRadius: number,
  beads: number = 10,
): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const curve = catmullRom(points);
  for (let index = 0; index < beads; index++) {
    const t: number = beads > 1 ? index / (beads - 1) : 0;
    const radius: number = rootRadius + (tipRadius - rootRadius) * t;
    parts.push(createHairClumpGeometry(curve(t), radius, 8));
  }
  return mergeHairParts(parts);
}

/** A uniform Catmull-Rom spline through `points`, sampled by `t` in [0, 1]. */
function catmullRom(points: readonly Vector3[]): (t: number) => Vector3 {
  if (points.length < 2) {
    throw new Error("A hair tail needs at least two points!");
  }
  const segments: number = points.length - 1;

  return function sample(t: number): Vector3 {
    const scaled: number = Math.min(Math.max(t, 0), 1) * segments;
    const segment: number = Math.min(Math.floor(scaled), segments - 1);
    const local: number = scaled - segment;

    const p0: Vector3 = points[Math.max(0, segment - 1)] as Vector3;
    const p1: Vector3 = points[segment] as Vector3;
    const p2: Vector3 = points[segment + 1] as Vector3;
    const p3: Vector3 = points[Math.min(points.length - 1, segment + 2)] as Vector3;

    const t2: number = local * local;
    const t3: number = t2 * local;

    const result = new Vector3();
    for (const axis of ["x", "y", "z"] as const) {
      result[axis] =
        0.5 *
        (2 * p1[axis] +
          (-p0[axis] + p2[axis]) * local +
          (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t2 +
          (-p0[axis] + 3 * p1[axis] - 3 * p2[axis] + p3[axis]) * t3);
    }
    return result;
  };
}

/** Mirror a point across the character's centre line. */
export function mirrorX(point: Vector3): Vector3 {
  return new Vector3(-point.x, point.y, point.z);
}

/**
 * Merge the parts of one hair style into a single geometry. Every builder
 * above produces indexed geometry with positions and normals; anything with
 * extra attributes (uvs from three's primitives) is trimmed to match.
 */
export function mergeHairParts(parts: readonly BufferGeometry[]): BufferGeometry {
  const normalized: BufferGeometry[] = parts.map((part: BufferGeometry) => {
    const trimmed: BufferGeometry = part.clone();
    for (const name of Object.keys(trimmed.attributes)) {
      if (name !== "position" && name !== "normal") {
        trimmed.deleteAttribute(name);
      }
    }
    if (!trimmed.getAttribute("normal")) {
      trimmed.computeVertexNormals();
    }
    return trimmed;
  });

  const merged: BufferGeometry | null = mergeGeometries(normalized, false);
  if (!merged) {
    throw new Error("Failed to merge hair geometry!");
  }
  return merged;
}
