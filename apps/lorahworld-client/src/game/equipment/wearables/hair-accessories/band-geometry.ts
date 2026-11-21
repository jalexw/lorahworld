import { BufferAttribute, BufferGeometry, Vector3 } from "three";
import { FABRIC_TILE_SPAN } from "../../fabric/fabric";

/** Points round a band's cross section. */
const SECTION: number = 12;
/** How square a band's cross section is (2 = an ellipse). */
const SECTION_EXPONENT: number = 3;

export interface IBandOptions {
  /** Half the band's width across the head, and half its thickness out from it. */
  readonly halfWidth: number;
  readonly halfThickness: number;
  /** A ring round the head (a wreath's vine) rather than a run with two ends. */
  readonly closed?: boolean;
  /** How much of the run, at each end, rounds off to a tip. */
  readonly tipShare?: number;
}

function signedPower(value: number, power: number): number {
  return Math.sign(value) * Math.pow(Math.abs(value), power);
}

/**
 * A band laid over the head along a run of points (head space) — a
 * headband, a ribbon, a tiara's band, a wreath's vine: a rounded,
 * flattened tube whose thickness stands out from the head (each point's
 * outward direction is from the head's centre) and whose width lies along
 * the head, tapering to a rounded tip at each end of an open run. Carries a
 * print's texture coordinates: along the band and across it.
 */
export function createBandGeometry(points: readonly Vector3[], options: IBandOptions): BufferGeometry {
  const count: number = points.length;
  const closed: boolean = options.closed ?? false;
  const tipShare: number = options.tipShare ?? 0.07;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tangent = new Vector3();
  const outward = new Vector3();
  const across = new Vector3();
  let travelled: number = 0;
  const rings: number = closed ? count + 1 : count;
  for (let ring = 0; ring < rings; ring++) {
    const index: number = ring % count;
    const point: Vector3 = points[index]!;
    const previous: Vector3 = points[closed ? (index - 1 + count) % count : Math.max(0, index - 1)]!;
    const next: Vector3 = points[closed ? (index + 1) % count : Math.min(count - 1, index + 1)]!;
    tangent.subVectors(next, previous).normalize();
    outward.copy(point).normalize();
    across.crossVectors(tangent, outward).normalize();
    outward.crossVectors(across, tangent).normalize();
    if (ring > 0) {
      travelled += point.distanceTo(points[(ring - 1) % count]!);
    }
    // Round the ends off into tips
    const t: number = count > 1 ? ring / (count - 1) : 0;
    const end: number = closed ? 1 : Math.min(1, Math.min(t, 1 - t) / tipShare);
    const taper: number = closed ? 1 : Math.sqrt(Math.max(0.02, 1 - Math.pow(1 - end, 2)));
    for (let step = 0; step <= SECTION; step++) {
      const angle: number = (step / SECTION) * Math.PI * 2;
      const power: number = 2 / SECTION_EXPONENT;
      const w: number = signedPower(Math.cos(angle), power) * options.halfWidth * taper;
      const h: number = signedPower(Math.sin(angle), power) * options.halfThickness * Math.max(0.35, taper);
      positions.push(
        point.x + across.x * w + outward.x * h,
        point.y + across.y * w + outward.y * h,
        point.z + across.z * w + outward.z * h,
      );
      uvs.push(travelled / FABRIC_TILE_SPAN, w / FABRIC_TILE_SPAN);
    }
  }
  const columns: number = SECTION + 1;
  for (let ring = 0; ring < rings - 1; ring++) {
    for (let step = 0; step < SECTION; step++) {
      const a: number = ring * columns + step;
      const b: number = a + columns;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
