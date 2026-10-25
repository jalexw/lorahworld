// precipitation-box.ts
//
// Rain and snow fall through a box round the camera. Each drop or flake
// has a fixed place in a tile of space the box's size, which drifts with
// the fall and the wind (`advancePrecipitationDrift`); the shader shows each
// one at whichever repeat of that tile lands inside the box round the
// camera (`precipitation-glsl.ts`). So the drops stay put in the world as
// the player walks through them — the box only decides which repeat is in
// view — and nothing but a few numbers changes per frame. Drift and camera
// are wrapped to the tile here, in double precision, so the shader works
// on small numbers however far the player has gone. Pure.

export interface IPrecipitationBox {
  /** Half the box's width and depth, round the camera (world units). */
  readonly half_extent: number;
  /** How far above and below the camera the box reaches (bottom is negative). */
  readonly top: number;
  readonly bottom: number;
}

export interface IVec3 {
  x: number;
  y: number;
  z: number;
}

/** The box's size along each axis. */
export function getPrecipitationBoxSize(box: IPrecipitationBox, out: IVec3 = { x: 0, y: 0, z: 0 }): IVec3 {
  out.x = box.half_extent * 2;
  out.y = box.top - box.bottom;
  out.z = box.half_extent * 2;
  return out;
}

/** A value wrapped into [0, span). */
export function wrapToSpan(value: number, span: number): number {
  if (!Number.isFinite(value) || !(span > 0)) {
    return 0;
  }
  const wrapped: number = value % span;
  return wrapped < 0 ? wrapped + span : wrapped;
}

/** Move the drift by a velocity for `delta` seconds, wrapped to the box's tile. */
export function advancePrecipitationDrift(
  drift: IVec3,
  velocity: Readonly<IVec3>,
  delta: number,
  box: IPrecipitationBox,
): IVec3 {
  const step: number = Math.max(0, Number.isFinite(delta) ? delta : 0);
  const size: number = box.half_extent * 2;
  drift.x = wrapToSpan(drift.x + velocity.x * step, size);
  drift.y = wrapToSpan(drift.y + velocity.y * step, box.top - box.bottom);
  drift.z = wrapToSpan(drift.z + velocity.z * step, size);
  return drift;
}

/** The camera's position wrapped to the box's tile. */
export function wrapCameraToBox(position: Readonly<IVec3>, box: IPrecipitationBox, out: IVec3): IVec3 {
  const size: number = box.half_extent * 2;
  out.x = wrapToSpan(position.x, size);
  out.y = wrapToSpan(position.y, box.top - box.bottom);
  out.z = wrapToSpan(position.z, size);
  return out;
}

/**
 * Where a particle at `unit` (its place in the tile, each axis in [0, 1))
 * shows relative to the camera — the CPU twin of the shader's
 * `precipitationOffset`, for tests.
 */
export function getPrecipitationOffset(
  unit: Readonly<IVec3>,
  drift: Readonly<IVec3>,
  camera_wrap: Readonly<IVec3>,
  box: IPrecipitationBox,
): IVec3 {
  const size: IVec3 = getPrecipitationBoxSize(box);
  const min: IVec3 = { x: -box.half_extent, y: box.bottom, z: -box.half_extent };
  const axis = (key: keyof IVec3): number =>
    wrapToSpan(unit[key] * size[key] + drift[key] - camera_wrap[key] - min[key], size[key]) + min[key];
  return { x: axis("x"), y: axis("y"), z: axis("z") };
}
