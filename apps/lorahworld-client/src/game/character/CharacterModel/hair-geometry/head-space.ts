import { Vector3 } from "three";

/**
 * Head space: the coordinate frame every hair style is authored in.
 *
 * The head is a sphere of radius {@link HEAD_RADIUS} centred on the origin,
 * +y is up and +z is the face. Directions on the head are spherical: `theta`
 * is the polar angle down from straight up and `phi` the azimuth measured
 * from the face toward the character's right (+x).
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

/** Mirror a point across the character's centre line. */
export function mirrorX(point: Vector3): Vector3 {
  return new Vector3(-point.x, point.y, point.z);
}
