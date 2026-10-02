import { SphereGeometry, type BufferGeometry } from "three";

/**
 * A round, chunky "bean" of a shoe: a ball stretched over the foot's
 * footprint, its underside pressed nearly flat into a sole, the toe longer
 * and lower than the heel — the soft, toy-like shoes of a cute character,
 * where the shoe used to be a box. Authored with the sole on y = 0 and the
 * shoe's middle at z = 0, toe toward +z.
 */
export interface ShoeShape {
  /** Heel to toe. */
  readonly length: number;
  readonly width: number;
  /** Sole to the top of the shoe. */
  readonly height: number;
}

/** How flat the underside is pressed (the share of the lower half kept). */
const SOLE_FLATTEN: number = 0.25;
/** How much of the length is in front of the shoe's middle. */
const TOE_SHARE: number = 0.6;
/** How much lower the top of the toe is than the top of the heel. */
const TOE_DROP: number = 0.35;

export function createShoeGeometry({ length, width, height }: ShoeShape): BufferGeometry {
  const geometry = new SphereGeometry(1, 24, 14);
  const positions = geometry.getAttribute("position");
  for (let index = 0; index < positions.count; index++) {
    const x: number = positions.getX(index);
    const y: number = positions.getY(index);
    const z: number = positions.getZ(index);
    const forward: number = z >= 0 ? z * TOE_SHARE : z * (1 - TOE_SHARE);
    const up: number =
      y >= 0 ? y * (1 - TOE_DROP * Math.max(0, z)) : y * SOLE_FLATTEN;
    positions.setXYZ(
      index,
      (x * width) / 2,
      ((up + SOLE_FLATTEN) * height) / (1 + SOLE_FLATTEN),
      forward * length,
    );
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
