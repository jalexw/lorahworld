import { LatheGeometry, Vector2, type BufferGeometry } from "three";
import type { ILimbSegmentRadii } from "@lorahworld/common/player";

/**
 * A limb segment turned on a lathe: round in section, running from its
 * near joint at the origin to its far joint at `length` up +y, with its
 * radius at `t` in [0, 1] along it given by `radius(t)` — so a thigh can
 * swell over the quadriceps and a calf bulge below the knee, where the old
 * segments were straight cylinders. The ends are closed.
 */
export function createLimbGeometry(
  length: number,
  radius: (t: number) => number,
  rows: number = 12,
  around: number = 14,
): BufferGeometry {
  const points: Vector2[] = [new Vector2(0, 0)];
  for (let row = 0; row <= rows; row++) {
    const t: number = row / rows;
    points.push(new Vector2(Math.max(0.001, radius(t)), t * length));
  }
  points.push(new Vector2(0, length));
  return new LatheGeometry(points, around);
}

/** A plain taper from the near radius to the far one. */
function taper({ top, bottom }: ILimbSegmentRadii, t: number): number {
  return top + (bottom - top) * t;
}

/** The thigh: full at the hip, easing in toward the knee. */
export function thighRadius(radii: ILimbSegmentRadii): (t: number) => number {
  return (t: number): number => taper(radii, Math.pow(t, 1.25)) + 0.012 * Math.sin(Math.PI * t);
}

/** The shin: a soft, chubby calf swelling below the knee, easing in to the ankle. */
export function shinRadius(radii: ILimbSegmentRadii): (t: number) => number {
  return (t: number): number =>
    taper(radii, Math.pow(t, 1.3)) + radii.top * 0.11 * Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.8)), 1.5);
}

/**
 * A trouser leg over the shin: hanging straight from the knee rather than
 * hugging the calf, with a little flare at the cuff.
 */
export function trouserShinRadius(radii: ILimbSegmentRadii): (t: number) => number {
  const straight: number = radii.top * 1.06;
  return (t: number): number => straight + radii.top * 0.06 * Math.pow(t, 3);
}

/** Where down the upper arm the deltoid swells most, and how far its swell spreads. */
const DELTOID_PEAK: number = 0.14;
const DELTOID_SPREAD: number = 0.16;

/**
 * The upper arm: the shoulder's bulk tapering to the elbow, swollen by
 * `deltoid` just below the shoulder (a defined deltoid cap; 0 for a smooth
 * shoulder).
 */
export function upperArmRadius(radii: ILimbSegmentRadii, deltoid: number = 0): (t: number) => number {
  return (t: number): number => {
    const offset: number = (t - DELTOID_PEAK) / DELTOID_SPREAD;
    return taper(radii, t) + 0.01 * Math.sin(Math.PI * t) + deltoid * Math.exp(-offset * offset);
  };
}

/** The forearm: a little fuller just below the elbow, easing in to the wrist. */
export function forearmRadius(radii: ILimbSegmentRadii): (t: number) => number {
  return (t: number): number =>
    taper(radii, Math.pow(t, 1.4)) + radii.top * 0.04 * Math.sin(Math.PI * Math.min(1, t / 0.6));
}
