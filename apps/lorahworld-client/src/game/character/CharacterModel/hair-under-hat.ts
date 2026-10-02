import type { HairStyle } from "@lorahworld/common/player";
import type { BufferGeometry } from "three";
import { getHairStyle } from "./hair-style-registry";

/**
 * What a hat or helmet covers of the head, in head space (see
 * `hair-geometry/head-space.ts`): the inside of its crown, as a profile of
 * radii up its axis. Every head wearable declares one, so the rig can keep
 * whatever is under it — the hair, and the head itself — from poking
 * through it.
 *
 * The profile is in the hat's own frame: the hat is drawn turned `tilt`
 * radians about the x axis through the head's centre (a wizard's hat leans
 * back), and heights and radii are measured along and around its axis.
 */
export interface HeadCovering {
  /** Stable id (the worn item type), for caching tucked hair. */
  readonly id: string;
  /** The underside of the brim: hair below it hangs free. */
  readonly brimY: number;
  /** The top of the crown's inside. */
  readonly topY: number;
  /**
   * The inside radius of the crown at height `y` (between `brimY` and
   * `topY`) around the hat's axis.
   */
  readonly innerRadius: (y: number) => number;
  /** The hat's lean about the x axis, as drawn. */
  readonly tilt: number;
}

/** How far inside the crown tucked hair is kept, clear of the hat's surface. */
export const HAIR_TUCK_MARGIN: number = 0.03;

/**
 * Where a point of hair goes under a hat: unchanged below the brim; above
 * it, drawn in toward the hat's axis until it is inside the crown, and down
 * under the crown's top — the hair pressed flat under the hat.
 */
export function tuckPointUnderHat(
  covering: HeadCovering,
  x: number,
  y: number,
  z: number,
): [number, number, number] {
  // Into the hat's frame (undo its lean)
  const cos: number = Math.cos(covering.tilt);
  const sin: number = Math.sin(covering.tilt);
  let hatY: number = y * cos + z * sin;
  let hatZ: number = -y * sin + z * cos;
  let hatX: number = x;
  if (hatY <= covering.brimY) {
    return [x, y, z];
  }
  hatY = Math.min(hatY, covering.topY - HAIR_TUCK_MARGIN);
  const limit: number = Math.max(0, covering.innerRadius(hatY) - HAIR_TUCK_MARGIN);
  const radius: number = Math.hypot(hatX, hatZ);
  if (radius > limit) {
    const shrink: number = radius > 0 ? limit / radius : 0;
    hatX *= shrink;
    hatZ *= shrink;
  }
  // ...and back into head space
  return [hatX, hatY * cos - hatZ * sin, hatY * sin + hatZ * cos];
}

/** Whether a point is inside the crown (with no margin), in head space. */
export function isInsideCrown(covering: HeadCovering, x: number, y: number, z: number): boolean {
  const cos: number = Math.cos(covering.tilt);
  const sin: number = Math.sin(covering.tilt);
  const hatY: number = y * cos + z * sin;
  const hatZ: number = -y * sin + z * cos;
  if (hatY <= covering.brimY) {
    return true;
  }
  if (hatY > covering.topY) {
    return false;
  }
  return Math.hypot(x, hatZ) <= covering.innerRadius(hatY);
}

/** A copy of `geometry` with every vertex tucked under the hat. */
export function tuckGeometryUnderHat(
  geometry: BufferGeometry,
  covering: HeadCovering,
): BufferGeometry {
  const tucked: BufferGeometry = geometry.clone();
  const positions = tucked.getAttribute("position");
  for (let index = 0; index < positions.count; index++) {
    const [x, y, z] = tuckPointUnderHat(
      covering,
      positions.getX(index),
      positions.getY(index),
      positions.getZ(index),
    );
    positions.setXYZ(index, x, y, z);
  }
  positions.needsUpdate = true;
  tucked.computeBoundingBox();
  tucked.computeBoundingSphere();
  return tucked;
}

/**
 * Each hair style tucked under each hat, built on first use and shared like
 * the styles' own geometry (there are only styles × hats of them).
 */
const TUCKED_HAIR = new Map<string, BufferGeometry | null>();

/** A hair style's geometry as worn under `covering` (or bare, without one). */
export function getHairGeometry(
  hairStyle: HairStyle,
  covering: HeadCovering | null,
): BufferGeometry | null {
  const geometry: BufferGeometry | null = getHairStyle(hairStyle).getGeometry();
  if (!covering || !geometry) {
    return geometry;
  }
  const key: string = `${hairStyle}|${covering.id}`;
  let tucked: BufferGeometry | null | undefined = TUCKED_HAIR.get(key);
  if (tucked === undefined) {
    tucked = tuckGeometryUnderHat(geometry, covering);
    TUCKED_HAIR.set(key, tucked);
  }
  return tucked;
}
