// leaf-pose.ts
//
// How a falling leaf is drawn: its quad tumbling about its own axis while
// it falls, settling flat (at its own heading) over a moment once it lands;
// grown in as it breaks off, shrunk away as it fades on the ground and at
// the edge of the effect's reach. Allocates nothing per frame.

import { Matrix4, PlaneGeometry, Quaternion, Vector3 } from "three";
import { edgeFade, smoothstep } from "../shared/life-math";
import type { ILeafPool } from "./leaf-pool";
import { LEAF_FADE_SECONDS } from "./leaf-pool-step";

/** Seconds a landed leaf takes to settle flat. */
export const LEAF_SETTLE_SECONDS = 0.3 as const satisfies number;
/** Seconds a new leaf takes to grow to its size (so none pops out of the canopy). */
export const LEAF_GROW_SECONDS = 0.4 as const satisfies number;

/** A unit quad standing in the xy-plane, its uvs mapped onto [u0, u1] of the atlas. */
export function createLeafQuad(u0: number, u1: number): PlaneGeometry {
  const quad = new PlaneGeometry(1, 1);
  const uv = quad.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, u0 + uv.getX(i) * (u1 - u0));
  }
  uv.needsUpdate = true;
  return quad;
}

/**
 * How much of its size leaf `i` shows: grown in, not yet faded on the
 * ground, and inside the effect's reach (`fade_radius`, fading over the
 * last `fade_width`) from the camera.
 */
export function leafVisibility(
  pool: ILeafPool,
  i: number,
  camera_x: number,
  camera_z: number,
  fade_radius: number,
  fade_width: number,
): number {
  const grown: number = smoothstep(0, LEAF_GROW_SECONDS, pool.age[i]!);
  const landed: number = pool.landed[i]!;
  const lying: number =
    landed < 0 ? 1 : 1 - smoothstep(pool.linger[i]!, pool.linger[i]! + LEAF_FADE_SECONDS, landed);
  const across: number = Math.hypot(pool.x[i]! - camera_x, pool.z[i]! - camera_z);
  return grown * lying * edgeFade(across, fade_radius, fade_width);
}

const UP = new Vector3(0, 1, 0);
const RIGHT = new Vector3(1, 0, 0);

export interface ILeafPoseScratch {
  readonly axis: Vector3;
  readonly tumble: Quaternion;
  readonly flat: Quaternion;
  readonly lay: Quaternion;
  readonly position: Vector3;
  readonly scale: Vector3;
}

export function createLeafPoseScratch(): ILeafPoseScratch {
  return {
    axis: new Vector3(),
    tumble: new Quaternion(),
    flat: new Quaternion(),
    lay: new Quaternion().setFromAxisAngle(RIGHT, -Math.PI / 2),
    position: new Vector3(),
    scale: new Vector3(),
  };
}

/** Leaf `i`'s instance matrix, drawn at `visibility` of its size. */
export function writeLeafMatrix(
  pool: ILeafPool,
  i: number,
  visibility: number,
  scratch: ILeafPoseScratch,
  out: Matrix4,
): Matrix4 {
  const { axis, tumble, flat, lay, position, scale } = scratch;
  axis.set(pool.axis_x[i]!, pool.axis_y[i]!, pool.axis_z[i]!);
  // The age stops when it lands, so the tumble holds its last turn
  tumble.setFromAxisAngle(axis, pool.age[i]! * pool.spin[i]!);
  const landed: number = pool.landed[i]!;
  if (landed >= 0) {
    flat.setFromAxisAngle(UP, pool.rest_yaw[i]!).multiply(lay);
    tumble.slerp(flat, smoothstep(0, LEAF_SETTLE_SECONDS, landed));
  }
  position.set(pool.x[i]!, pool.y[i]!, pool.z[i]!);
  scale.setScalar(pool.size[i]! * visibility);
  return out.compose(position, tumble, scale);
}
