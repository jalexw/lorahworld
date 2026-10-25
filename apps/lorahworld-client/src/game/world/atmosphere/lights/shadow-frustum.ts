// shadow-frustum.ts
//
// Where the sky light's shadow camera stands. It shadows one square of the
// world (`extent` units wide) round a focus just ahead of the camera, on
// the ground under it, looking along the light; and it only ever moves by
// whole shadow-map texels in its own view plane, so as the player walks
// the shadow map's texels stay put on the world and shadow edges do not
// shimmer. Its direction is held still until the light has turned by a
// noticeable step (`stepLightDirection`) for the same reason: the sun
// creeps across the sky, and a shadow camera turning a little every frame
// resamples every edge every frame. Pure: three.js math only.

import { Vector3 } from "three";

/** How far toward the light from its focus the shadow camera stands. */
export const SHADOW_CAMERA_DISTANCE = 80 as const satisfies number;
/** Its far plane: as far again beyond the focus, for valleys and cliffs below. */
export const SHADOW_CAMERA_FAR = 160 as const satisfies number;
export const SHADOW_CAMERA_NEAR = 0.5 as const satisfies number;
/** The focus sits this share of half the shadowed square ahead of the camera. */
export const SHADOW_FOCUS_AHEAD_SHARE = 0.3 as const satisfies number;
/** How far the light must turn before the shadows follow it (0.15°). */
export const SHADOW_DIRECTION_STEP_RADIANS: number = (0.15 * Math.PI) / 180;

/** Depth bias, and the normal bias in shadow-map texels (scaled to the quality). */
export const SHADOW_DEPTH_BIAS = -0.0004 as const satisfies number;
export const SHADOW_NORMAL_BIAS_TEXELS = 1.5 as const satisfies number;

const WORLD_UP: Readonly<Vector3> = new Vector3(0, 1, 0);

/**
 * The basis three.js gives a camera looking along `-direction` with +y up
 * (`Matrix4.lookAt`): its view plane's right and up axes.
 */
export function shadowViewBasis(direction: Readonly<Vector3>, right: Vector3, up: Vector3): void {
  right.crossVectors(WORLD_UP, direction);
  if (right.lengthSq() < 1e-10) {
    right.set(1, 0, 0);
  }
  right.normalize();
  up.crossVectors(direction, right).normalize();
}

export interface IShadowCameraPlacement {
  /** Where the light points (its target) and where it stands. */
  readonly target: Vector3;
  readonly position: Vector3;
}

export function createShadowCameraPlacement(): IShadowCameraPlacement {
  return { target: new Vector3(), position: new Vector3() };
}

const right = new Vector3();
const up = new Vector3();

/**
 * Place the shadow camera for a light shining from `direction` (unit,
 * toward the light) over `focus`, snapped to the texels of an `extent`-wide
 * map of `map_size` texels, into `out`.
 */
export function placeShadowCamera(
  direction: Readonly<Vector3>,
  focus: Readonly<Vector3>,
  extent: number,
  map_size: number,
  out: IShadowCameraPlacement,
): IShadowCameraPlacement {
  const texel: number = extent / map_size;
  shadowViewBasis(direction, right, up);
  const across: number = Math.round(focus.dot(right) / texel) * texel;
  const along: number = Math.round(focus.dot(up) / texel) * texel;
  const depth: number = focus.dot(direction);
  out.target
    .copy(right)
    .multiplyScalar(across)
    .addScaledVector(up, along)
    .addScaledVector(direction, depth);
  out.position.copy(out.target).addScaledVector(direction, SHADOW_CAMERA_DISTANCE);
  return out;
}

/**
 * The point the shadowed square is centred on: ahead of the camera along
 * its view (flattened), at `ground_y` — the ground, not the camera's height,
 * or a low sun would slide the square far off to one side.
 */
export function shadowFocus(
  camera_position: Readonly<Vector3>,
  view_direction: Readonly<Vector3>,
  ground_y: number,
  extent: number,
  out: Vector3,
): Vector3 {
  const horizontal: number = Math.hypot(view_direction.x, view_direction.z);
  const ahead: number = horizontal > 1e-6 ? (extent / 2) * SHADOW_FOCUS_AHEAD_SHARE / horizontal : 0;
  return out.set(
    camera_position.x + view_direction.x * ahead,
    ground_y,
    camera_position.z + view_direction.z * ahead,
  );
}

/**
 * Move `current` to `target` only once they are more than `step` radians
 * apart. Returns whether it moved.
 */
export function stepLightDirection(
  current: Vector3,
  target: Readonly<Vector3>,
  step: number = SHADOW_DIRECTION_STEP_RADIANS,
): boolean {
  if (current.angleTo(target) <= step) {
    return false;
  }
  current.copy(target);
  return true;
}
