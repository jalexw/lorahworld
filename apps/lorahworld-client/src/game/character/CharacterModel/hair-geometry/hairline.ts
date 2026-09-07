import { angleFromFace, degrees, signedAngleFromFace } from "./head-space";

/**
 * Where a style's hair ends and how thick it is: hairlines built from
 * degree keyframes, and the radius profiles of the shells that stop at them.
 */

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

/**
 * A shell that is `full` thick over the top of the head and thins to
 * `stubble` at the hairline around the sides and back — a faded cut. The
 * taper starts at `fadeStart` (a polar angle per azimuth) and reaches the
 * stubble radius exactly at `hairline`; in front of `fadeFromFace` (the
 * forehead and fringe) the shell stays full to the hairline.
 */
export function fadedRadius(
  full: ShellRadius,
  stubble: number,
  fadeStart: Hairline,
  hairline: Hairline,
  fadeFromFace: number = degrees(40),
): ShellRadius {
  return (theta: number, phi: number): number => {
    const fullRadius: number = full(theta, phi);
    if (angleFromFace(phi) < fadeFromFace) {
      return fullRadius;
    }
    const start: number = fadeStart(phi);
    const end: number = hairline(phi);
    if (theta <= start || end <= start) {
      return fullRadius;
    }
    const t: number = smoothstep((theta - start) / (end - start));
    return fullRadius + (stubble - fullRadius) * t;
  };
}
