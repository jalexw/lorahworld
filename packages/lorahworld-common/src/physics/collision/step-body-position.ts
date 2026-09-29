// step-body-position.ts
//
// Carry a body along its velocity for one step through the world: across
// first (swept against walls, see `move-body.ts`), then up or down —
// bumping its head on ceilings, landing on (or stepping up onto) what is
// beneath it, and staying planted walking down gentle slopes.

import { MAX_STEP_DOWN_HEIGHT } from "../PlayerMovementTuning";
import type { IWorldCollision } from "./WorldCollision";
import type { IPlayerCollisionBody } from "./PlayerCollisionBody";
import {
  bodyCeilingHeight,
  bodySupportHeight,
  overlappedBlockCells,
} from "./body-contacts";
import { moveBodyHorizontally } from "./move-body";

type TVector3 = [number, number, number];

export interface IBodyStepFooting {
  /** Whether the body started the step standing on its footing. */
  on_ground: boolean;
  /** Whether it jumped this step (so it must not be planted back down). */
  jumped: boolean;
}

export function stepBodyPosition(
  collision: IWorldCollision,
  body: IPlayerCollisionBody,
  position: readonly [number, number, number],
  velocity: readonly [number, number, number],
  delta_time: number,
  footing: IBodyStepFooting,
): [position: TVector3, velocity: TVector3] {
  let [x, y, z] = position;
  let [vx, vy, vz] = velocity;

  // Across. Blocks the body is already inside (streamed in late around it)
  // are let go of so it can walk out, never trapped.
  const moved = moveBodyHorizontally(
    {
      collision,
      body,
      feet_y: y,
      overlapped: overlappedBlockCells(collision, x, z, y, body),
    },
    x,
    z,
    vx * delta_time,
    vz * delta_time,
  );
  x = moved.x;
  z = moved.z;
  if (moved.stopped_x) {
    vx = 0;
  }
  if (moved.stopped_z) {
    vz = 0;
  }

  // Up: the head stops at the first ceiling in its way
  let next_y: number = y + vy * delta_time;
  if (vy > 0) {
    const ceiling: number | null = bodyCeilingHeight(
      collision,
      x,
      z,
      y + body.height,
      next_y + body.height,
      body.radius,
    );
    if (ceiling !== null) {
      next_y = Math.max(y, ceiling - body.height);
      vy = 0;
    }
  }

  // Down: the footing is looked up from where the feet were, so a fall of
  // any speed lands on the first floor it passes rather than through it
  const footing_y: number = bodySupportHeight(collision, x, z, y, body.radius);
  if (next_y < footing_y) {
    // Landing, walking up a slope, or stepping up onto a ledge
    next_y = footing_y;
    vy = 0;
  } else if (
    footing.on_ground &&
    !footing.jumped &&
    vy <= 0 &&
    next_y - footing_y <= MAX_STEP_DOWN_HEIGHT
  ) {
    // Walking down a slope or a small step: stay planted on the ground
    // instead of skipping off it
    next_y = footing_y;
    vy = 0;
  }
  y = next_y;

  return [
    [x, y, z],
    [vx, vy, vz],
  ];
}
