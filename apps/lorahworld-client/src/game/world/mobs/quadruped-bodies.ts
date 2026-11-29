// quadruped-bodies.ts
//
// Where the four-legged biome animals' legs meet their bodies, as data:
// each body as the ellipsoid its legs hang into, and the hips the legs
// swing from — sunk into the body's underside, with the top of each leg
// inside it — so a leg always meets the body, however far it swings. Pure,
// unit tested; SheepModel (woolly and shorn), MountainGoatModel and
// CamelModel draw from it.

import {
  SHEEP_FLEECE_CENTER_Y,
  SHEEP_FLEECE_SEMI_AXES,
  SHEEP_SHORN_COAT_CENTER_Y,
  SHEEP_SHORN_COAT_SEMI_AXES,
} from "./sheep-fleece";
import {
  QUADRUPED_LEG_CORNERS,
  quadrupedLegPhaseOffset,
  type QuadrupedGait,
} from "./quadruped-gait";

/** An ellipsoid: its centre and its semi-axes (half its width, height and length). */
export interface IBodyEllipsoid {
  readonly center: readonly [x: number, y: number, z: number];
  readonly semiAxes: readonly [x: number, y: number, z: number];
}

export interface IQuadrupedBody {
  /** The body the legs hang into. */
  readonly torso: IBodyEllipsoid;
  /** Height of the hips the legs swing from (inside the torso); each leg reaches from here to the ground. */
  readonly hipHeight: number;
  /** How far each leg hangs out from the spine (x) and forward or back of the middle (z). */
  readonly legSpread: readonly [x: number, z: number];
  /** A leg's radius where it leaves the hip. */
  readonly legTopRadius: number;
  /** How far a leg swings forward and back at a full stride (radians). */
  readonly legSwing: number;
}

/** The sheep's legs hang into the core of its fleece. */
export const SHEEP_BODY: IQuadrupedBody = {
  torso: { center: [0, SHEEP_FLEECE_CENTER_Y, 0], semiAxes: SHEEP_FLEECE_SEMI_AXES },
  hipHeight: 0.54,
  legSpread: [0.14, 0.24],
  legTopRadius: 0.05,
  legSwing: 0.38,
};

/**
 * A shorn sheep: the same legs hanging from the same height into its far
 * slimmer barrel, set in a little closer beneath it so their tops stay
 * hidden in it.
 */
export const SHEEP_SHORN_BODY: IQuadrupedBody = {
  torso: { center: [0, SHEEP_SHORN_COAT_CENTER_Y, 0], semiAxes: SHEEP_SHORN_COAT_SEMI_AXES },
  hipHeight: SHEEP_BODY.hipHeight,
  legSpread: [0.11, 0.2],
  legTopRadius: SHEEP_BODY.legTopRadius,
  legSwing: SHEEP_BODY.legSwing,
};

/** The goat's stocky torso, its legs set in close beneath it. */
export const MOUNTAIN_GOAT_BODY: IQuadrupedBody = {
  torso: { center: [0, 0.74, 0], semiAxes: [0.255, 0.27, 0.405] },
  hipHeight: 0.64,
  legSpread: [0.11, 0.22],
  legTopRadius: 0.07,
  legSwing: 0.48,
};

/** The camel's deep body, carried high on long legs. */
export const CAMEL_BODY: IQuadrupedBody = {
  torso: { center: [0, 1.32, 0], semiAxes: [0.36, 0.33, 0.65] },
  hipHeight: 1.22,
  legSpread: [0.17, 0.38],
  legTopRadius: 0.09,
  legSwing: 0.37,
};

/**
 * Where a point is relative to an ellipsoid's surface: the sum of its
 * squared offsets from the centre over the semi-axes — below 1 inside,
 * 1 on the surface, above 1 outside.
 */
export function ellipsoidLevel(
  ellipsoid: IBodyEllipsoid,
  point: readonly [x: number, y: number, z: number],
): number {
  return point.reduce(
    (sum, value, axis) =>
      sum + ((value - ellipsoid.center[axis]!) / ellipsoid.semiAxes[axis]!) ** 2,
    0,
  );
}

/** The height of an ellipsoid's underside over (x, z); null outside its footprint. */
export function ellipsoidUndersideAt(ellipsoid: IBodyEllipsoid, x: number, z: number): number | null {
  const [cx, cy, cz] = ellipsoid.center;
  const [a, b, c] = ellipsoid.semiAxes;
  const footprint: number = ((x - cx) / a) ** 2 + ((z - cz) / c) ** 2;
  if (footprint > 1) {
    return null;
  }
  return cy - b * Math.sqrt(1 - footprint);
}

/** One leg: where its hip is over the ground, and its phase in the gait. */
export interface IQuadrupedLeg {
  readonly x: number;
  readonly z: number;
  readonly phaseOffset: number;
}

/** The four legs of a body, front left first, each with its phase in the gait. */
export function layQuadrupedLegs(body: IQuadrupedBody, gait: QuadrupedGait): IQuadrupedLeg[] {
  const [spreadX, spreadZ] = body.legSpread;
  return QUADRUPED_LEG_CORNERS.map((corner) => ({
    x: corner.side * spreadX,
    z: corner.front ? spreadZ : -spreadZ,
    phaseOffset: quadrupedLegPhaseOffset(gait, corner),
  }));
}
