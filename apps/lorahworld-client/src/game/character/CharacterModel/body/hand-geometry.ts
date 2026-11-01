import { type BufferGeometry, CapsuleGeometry, Quaternion, SphereGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * A hand: a soft mitten — a round palm a little flatter from the palm to
 * the back than it is across — with a stubby thumb. Authored in the hand
 * group's rest frame (the arm hanging at the side: +x out from the body on
 * the right, +z forward), centred on the wrist joint like the old ball
 * hand, so a held item still sits in the middle of the grip. The thumb
 * rides on the front of the hand, turned in toward the body, the way a
 * relaxed hand hangs.
 */

/** The palm's shape, as shares of the hand's radius: thinner palm to back (x). */
const PALM_SCALE = new Vector3(0.84, 1.04, 1);
/** The thumb's thickness and length, as shares of the hand's radius. */
const THUMB_RADIUS: number = 0.34;
const THUMB_LENGTH: number = 0.42;
/** Where the thumb's middle sits (shares of the hand's radius; x toward the body on the right hand). */
const THUMB_CENTER = new Vector3(-0.32, -0.08, 0.86);
/** Which way it points: forward and a little down and in. */
const THUMB_DIRECTION = new Vector3(-0.35, -0.55, 0.76).normalize();

const CACHE = new Map<string, BufferGeometry>();

/**
 * The mitten for a hand of `radius` on one side (`side` 1 = the right
 * hand, -1 the left, mirrored across the body), built once and shared.
 */
export function getHandGeometry(radius: number, side: 1 | -1): BufferGeometry {
  const key: string = `${radius}|${side}`;
  let geometry: BufferGeometry | undefined = CACHE.get(key);
  if (!geometry) {
    geometry = createHandGeometry(radius, side);
    CACHE.set(key, geometry);
  }
  return geometry;
}

export function createHandGeometry(radius: number, side: 1 | -1): BufferGeometry {
  const palm: BufferGeometry = new SphereGeometry(radius, 16, 12).scale(
    PALM_SCALE.x,
    PALM_SCALE.y,
    PALM_SCALE.z,
  );
  const thumbRadius: number = radius * THUMB_RADIUS;
  const thumb: BufferGeometry = new CapsuleGeometry(thumbRadius, radius * THUMB_LENGTH, 4, 10);
  const direction: Vector3 = THUMB_DIRECTION.clone().setX(THUMB_DIRECTION.x * side);
  thumb.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction));
  thumb.translate(THUMB_CENTER.x * side * radius, THUMB_CENTER.y * radius, THUMB_CENTER.z * radius);
  for (const part of [palm, thumb]) {
    part.deleteAttribute("uv");
  }
  // Both parts keep their own smooth normals (transformed with them)
  const merged: BufferGeometry | null = mergeGeometries([palm, thumb]);
  palm.dispose();
  thumb.dispose();
  if (!merged) {
    throw new Error("Failed to build a hand!");
  }
  return merged;
}
