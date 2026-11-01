import { type BufferGeometry, Euler, Matrix4, SphereGeometry, Vector3 } from "three";

/**
 * Ear geometry, in head space for the ear on the character's right (+x);
 * `Ears` mirrors it onto the left. The ear is a flattened oval — thin
 * through, taller than it is wide — set on the side of the head a little
 * behind its middle and low, level with the nose (the baby-faced
 * proportion of the rest of the face), turned forward so its back rim
 * stands off the head, its top leaning back and out. Its inner bowl is a smaller, darker oval standing
 * just proud of its outer face.
 */

/** How a style draws the top of the ear out into a point. */
export interface EarTip {
  /** How far the top is drawn up (a share of the ear's half height). */
  readonly length: number;
  /** How far it is swept back. */
  readonly back: number;
  /** How far it leans out from the head. */
  readonly flare: number;
}

/** The middle of the ear's base, in head space (on the head's surface). */
export const EAR_CENTER = new Vector3(0.71, -0.1, -0.04);
export const EAR_HALF_HEIGHT: number = 0.15;
export const EAR_HALF_WIDTH: number = 0.11;
export const EAR_HALF_THICKNESS: number = 0.045;

/**
 * The ear is turned to face forward of the side, so its front edge meets
 * the head and its back rim stands off it, and its top leans back and out.
 */
const EAR_TURN = new Euler(-0.2, -0.62, -0.16, "YXZ");

/** The inner bowl's size and place, as shares of the ear's own. */
const BOWL_SCALE = new Vector3(0.45, 0.62, 0.55);
const BOWL_OFFSET = new Vector3(EAR_HALF_THICKNESS * 0.62, -0.012, 0.012);

function smoothstep(t: number): number {
  const clamped: number = Math.min(1, Math.max(0, t));
  return clamped * clamped * (3 - 2 * clamped);
}

/**
 * An oval of the given half sizes (x out from the head, y up, z forward),
 * its top drawn out by `tip` — then turned and set on the head.
 */
function createOval(size: Vector3, offset: Vector3, tip: EarTip): BufferGeometry {
  const geometry = new SphereGeometry(1, 20, 14);
  const positions = geometry.getAttribute("position");
  const point = new Vector3();
  for (let index = 0; index < positions.count; index++) {
    point.fromBufferAttribute(positions, index);
    // How far up the top half of the ear this point is, eased so the
    // point grows from the upper rim rather than the middle
    const top: number = smoothstep(point.y) ** 2;
    const y: number = point.y * size.y * (1 + tip.length * top);
    const z: number = point.z * size.z * (1 - 0.55 * top * Math.min(1, tip.length)) - tip.back * size.y * top;
    const x: number = point.x * size.x + tip.flare * size.y * top;
    positions.setXYZ(index, x + offset.x, y + offset.y, z + offset.z);
  }
  geometry.applyMatrix4(new Matrix4().makeRotationFromEuler(EAR_TURN));
  geometry.translate(EAR_CENTER.x, EAR_CENTER.y, EAR_CENTER.z);
  geometry.deleteAttribute("uv");
  geometry.computeVertexNormals();
  return geometry;
}

/** The ear's outside: skin. */
export function createEarGeometry(tip: EarTip): BufferGeometry {
  return createOval(
    new Vector3(EAR_HALF_THICKNESS, EAR_HALF_HEIGHT, EAR_HALF_WIDTH),
    new Vector3(),
    tip,
  );
}

/** The ear's inner bowl: a darker oval on its outer face, following its point. */
export function createEarBowlGeometry(tip: EarTip): BufferGeometry {
  return createOval(
    new Vector3(EAR_HALF_THICKNESS, EAR_HALF_HEIGHT, EAR_HALF_WIDTH).multiply(BOWL_SCALE),
    BOWL_OFFSET,
    { length: tip.length * 1.1, back: tip.back * 0.8, flare: tip.flare * 0.8 },
  );
}
