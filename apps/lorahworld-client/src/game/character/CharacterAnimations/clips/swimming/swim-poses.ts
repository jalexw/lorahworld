// swim-poses.ts
//
// What the swimming clips share. A swimmer's body floats with
// SWIM_FLOAT_SUBMERSION of its height under the water (see the common
// package's `physics/water/swimming.ts`), the waterline at its neck. Treading
// water it stays upright there; swimming along it lies forward in the water
// — the whole `body` group leaning about the ground point under the hips —
// lifted so the eyes stay just clear of the surface and slid back so the
// chest stays over the spot the physics puts the swimmer on. Where that is
// depends on the rig's proportions, so the stroke clips are factories of the
// rig's shape, like the crouch's.
//
// Sign conventions are the other clips' (the character faces +Z): negative
// rotation.x swings a limb forward (for an arm: up in front), a lower arm's
// negative x bends the elbow, a lower leg's positive x folds the shin back,
// a foot's positive x points the toes; `armRight` raises out to the side
// with positive z, `armLeft` with negative z; the `body`'s positive x leans
// it forward.

import { SWIM_FLOAT_SUBMERSION } from "@lorahworld/common/physics";
import type { IPlayerModelShape } from "@lorahworld/common/player";

export type V3 = [number, number, number];

/** How far over the waterline the eyes ride while swimming along (rig units). */
export const SWIM_EYE_CLEARANCE = 0.14 as const satisfies number;

/** The breaststroke's lean forward (radians from upright). */
export const BREASTSTROKE_LEAN = 1.05 as const satisfies number;

/** The front crawl's lean: lying flatter along the water. */
export const CRAWL_LEAN = 1.25 as const satisfies number;

/** The `body` group's pose for a swimmer leaning `lean` forward: its lift and slide. */
export interface ISwimBodyPlacement {
  position: V3;
  rotation: V3;
}

/**
 * Lean the whole body forward by `lean`, lifted so the eyes sit
 * SWIM_EYE_CLEARANCE over the float's waterline and slid back so the
 * chest stays over the feet's spot.
 */
export function swimBodyPlacement(shape: IPlayerModelShape, lean: number): ISwimBodyPlacement {
  const waterline: number = SWIM_FLOAT_SUBMERSION * shape.top.y;
  const lift: number = waterline + SWIM_EYE_CLEARANCE - shape.eyes.y * Math.cos(lean);
  const slide: number = -shape.chest.y * Math.sin(lean);
  return { position: [0, lift, slide], rotation: [lean, 0, 0] };
}

/** Where a point on the rig's axis `height` up its rest pose ends up under a placement. */
export function placedHeight(placement: ISwimBodyPlacement, height: number): number {
  return height * Math.cos(placement.rotation[0]) + placement.position[1];
}
