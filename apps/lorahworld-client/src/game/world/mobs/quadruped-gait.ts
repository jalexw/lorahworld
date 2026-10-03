// quadruped-gait.ts
//
// Which legs of a four-legged animal swing together: the phase offset of
// each leg in a gait cycle, so a model only has to say which gait it walks
// in. Pure and unit tested; the models add the offset to their gait phase
// (`animal-gait.ts`) every frame.
//
// - `trot`: diagonal pairs in step (front left with hind right) — the
//   sheep.
// - `pace`: the legs of each side in step, the two sides in turn — the
//   camel's rolling amble.
// - `bound`: the front pair together, then the hind pair — the mountain
//   goat springing over the rocks.

export const QUADRUPED_GAITS = ["trot", "pace", "bound"] as const satisfies readonly string[];
export type QuadrupedGait = (typeof QUADRUPED_GAITS)[number];

/** A leg by where it is on the body. */
export interface IQuadrupedLegCorner {
  readonly front: boolean;
  /** The animal's own left: -x, as models face +z. */
  readonly left: boolean;
}

/** The four corners, front left first, each with the side of the body it is on. */
export const QUADRUPED_LEG_CORNERS: readonly (IQuadrupedLegCorner & { readonly side: -1 | 1 })[] = [
  { front: true, left: true, side: -1 },
  { front: true, left: false, side: 1 },
  { front: false, left: true, side: -1 },
  { front: false, left: false, side: 1 },
];

/** The phase offset (0 or π) of a leg in a gait: legs with the same offset move together. */
export function quadrupedLegPhaseOffset(gait: QuadrupedGait, leg: IQuadrupedLegCorner): number {
  switch (gait) {
    case "trot":
      return leg.front === leg.left ? 0 : Math.PI;
    case "pace":
      return leg.left ? 0 : Math.PI;
    case "bound":
      return leg.front ? 0 : Math.PI;
  }
}
