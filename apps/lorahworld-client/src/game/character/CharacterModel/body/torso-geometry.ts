import { BufferAttribute, BufferGeometry } from "three";
import { createLoftFabricUVs } from "@/game/equipment/fabric/fabric-uv";
import { torsoRingAt, type TorsoRing } from "./torso-profile";

/** How square the torso's cross sections are (2 = an ellipse): nearly round, for a soft, rounded body. */
const CROSS_SECTION_EXPONENT: number = 2.15;
const AROUND: number = 28;

/** `sign(value) * |value| ^ power`. */
function signedPower(value: number, power: number): number {
  return Math.sign(value) * Math.pow(Math.abs(value), power);
}

/**
 * Where a point of a torso cross section lies (`[x, z]`): `angle` round it
 * from the front (+z) toward +x, `inflate` outside the body. Garments built
 * over the torso (the skirt) use it to sit on the same body.
 */
export function torsoSectionPoint(
  ring: TorsoRing,
  angle: number,
  inflate: number,
): [number, number] {
  const power: number = 2 / CROSS_SECTION_EXPONENT;
  const across: number = signedPower(Math.sin(angle), power);
  const forward: number = signedPower(Math.cos(angle), power);
  const reach: number = forward >= 0 ? ring.front : ring.back;
  return [across * (ring.halfWidth + inflate), ring.z + forward * (reach + inflate)];
}

export interface TorsoSectionOptions {
  /** How far outside the body this layer sits (a shirt over the skin, a belt over the trousers). */
  readonly inflate?: number;
  /** Rings along the section. */
  readonly rows?: number;
  /**
   * Where the section ends at the top, per angle round it (from the front
   * toward +x), instead of a level `toY`: a neckline scooped down at the
   * front. The rows run from `fromY` to it at every angle.
   */
  readonly topAt?: (angle: number) => number;
  readonly capBottom?: boolean;
  readonly capTop?: boolean;
}

/**
 * The torso's surface between two heights: a loft through its cross
 * sections, `inflate` outside the body, optionally closed at either end.
 * The shirt, the trousers and the belt are each a section of the same body.
 * Its seam runs down the back, and it carries a print's texture
 * coordinates (`fabric-uv.ts`).
 */
export function createTorsoSectionGeometry(
  rings: readonly TorsoRing[],
  fromY: number,
  toY: number,
  options: TorsoSectionOptions = {},
): BufferGeometry {
  const rows: number = options.rows ?? 16;
  const inflate: number = options.inflate ?? 0;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let row = 0; row <= rows; row++) {
    for (let step = 0; step <= AROUND; step++) {
      // Angle 0 faces forward (+z), increasing toward +x; the seam is at the back
      const angle: number = Math.PI + (step / AROUND) * Math.PI * 2;
      const top: number = options.topAt ? options.topAt(angle) : toY;
      const y: number = fromY + ((top - fromY) * row) / rows;
      const [x, z] = torsoSectionPoint(torsoRingAt(rings, y), angle, inflate);
      positions.push(x, y, z);
    }
  }
  const columns: number = AROUND + 1;
  for (let row = 0; row < rows; row++) {
    for (let step = 0; step < AROUND; step++) {
      const a: number = row * columns + step;
      const b: number = a + columns;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }

  const cap = (row: number, y: number, facingUp: boolean): void => {
    const ring = torsoRingAt(rings, y);
    const center: number = positions.length / 3;
    positions.push(0, y + (facingUp ? 0.01 : -0.01), ring.z);
    for (let step = 0; step < AROUND; step++) {
      const a: number = row * columns + step;
      if (facingUp) {
        indices.push(center, a, a + 1);
      } else {
        indices.push(center, a + 1, a);
      }
    }
  };
  if (options.capBottom) {
    cap(0, fromY, false);
  }
  if (options.capTop) {
    cap(rows, toY, true);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute(
    "uv",
    new BufferAttribute(
      createLoftFabricUVs(positions, columns, AROUND / 2),
      2,
    ),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
