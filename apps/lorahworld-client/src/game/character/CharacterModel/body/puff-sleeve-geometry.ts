import { BufferAttribute, BufferGeometry } from "three";
import { createLoftFabricUVs } from "@/game/equipment/fabric/fabric-uv";

/** Vertices round a puff sleeve (a multiple of its gathers' count, so each lands on a column). */
const AROUND: number = 36;
/** Rings from the top of the puff to its band. */
const ROWS: number = 14;
/** How many gathers are pressed round the puff, and how deep (a share of its radius). */
const GATHERS: number = 9;
const GATHER_DEPTH: number = 0.06;

/** The shape of a puff sleeve over one upper arm, in the arm's frame (+y from the shoulder joint toward the elbow). */
export interface IPuffSleeveShape {
  /** How far above the shoulder joint the puff starts, domed over the shoulder ball. */
  readonly rise: number;
  /** Where its band ties it off, down the upper arm from the shoulder joint. */
  readonly band: number;
  /** Its fullest radius, and the arm's radius at the band it gathers into. */
  readonly radius: number;
  readonly bandRadius: number;
}

/** Where down the upper arm a puff is tied off by its band. */
const PUFF_BAND_AT: number = 0.46;

/**
 * A puff for an upper arm of this length, over a shoulder ball of this
 * radius, gathering into the arm (its radius `armRadius(t)` along it) at
 * its band — loose enough to clear the arm anywhere above the band.
 */
export function createPuffSleeveShape(
  upperArmLength: number,
  shoulderRadius: number,
  armRadius: (t: number) => number,
): IPuffSleeveShape {
  let widest: number = 0;
  for (let t = 0.2; t <= PUFF_BAND_AT; t += 0.02) {
    widest = Math.max(widest, armRadius(t));
  }
  return {
    rise: shoulderRadius * 1.15,
    band: upperArmLength * PUFF_BAND_AT,
    radius: Math.max(shoulderRadius * 1.38, widest * 2),
    bandRadius: widest + 0.012,
  };
}

/** The puff's radius at `t` down it (0 at its top, 1 at the band), before its gathers. */
export function puffSleeveRadius(shape: IPuffSleeveShape, t: number): number {
  // A balloon: domed over the shoulder, fullest a third of the way down, drawn in to the band
  const dome: number = Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, t / 0.32), 2)));
  const gather: number = t <= 0.32 ? 1 : 1 - Math.pow((t - 0.32) / 0.68, 2.2);
  const full: number = shape.radius * dome * (0.25 + 0.75 * gather);
  return t >= 1 ? shape.bandRadius : Math.max(full, t > 0.5 ? shape.bandRadius : 0.004);
}

/**
 * A round puff sleeve, gathered: turned about the upper arm's axis from a
 * dome over the shoulder ball, swelling to its fullest and drawn in to the
 * band above the elbow, with soft gathers pressed round it that fade out at
 * the dome and the band. Carries a print's texture coordinates.
 */
export function createPuffSleeveGeometry(shape: IPuffSleeveShape): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const top: number = -shape.rise;
  for (let row = 0; row <= ROWS; row++) {
    const t: number = row / ROWS;
    const y: number = top + (shape.band - top) * t;
    const base: number = puffSleeveRadius(shape, t);
    const fade: number = Math.sin(Math.PI * Math.min(1, t * 1.15));
    for (let step = 0; step <= AROUND; step++) {
      const angle: number = Math.PI + (step / AROUND) * Math.PI * 2;
      const radius: number = base * (1 + GATHER_DEPTH * fade * Math.cos(angle * GATHERS));
      positions.push(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
    }
  }
  const columns: number = AROUND + 1;
  for (let row = 0; row < ROWS; row++) {
    for (let step = 0; step < AROUND; step++) {
      const a: number = row * columns + step;
      const b: number = a + columns;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute(
    "uv",
    new BufferAttribute(createLoftFabricUVs(positions, columns, AROUND / 2, (_row, index) => -positions[index * 3 + 1]!), 2),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
