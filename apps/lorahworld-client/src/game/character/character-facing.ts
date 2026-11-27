// character-facing.ts
//
// Which way a character turns to face this frame (pure), for the rotation
// controller. On the move, the way they go. Standing still while acting out
// an emote, the way the performer faced as they began it — sent with the
// emote, so every client turns them the same way, the performer's own
// included, and the local player can circle the camera round their own
// wave or dance. Otherwise standing still, the local player faces where the
// camera aims, and anyone else keeps facing the way they last did: this
// client cannot see where another player looks.
//
// Headings are yaws in radians with forward = (sin yaw, 0, cos yaw), as the
// rig's own rotation about y.

/** Slower than this across the ground counts as standing still (units/s). */
export const CHARACTER_FACING_MOVING_SPEED = 0.01 as const satisfies number;

export interface ICharacterFacingInputs {
  /** The character's velocity; null while it is not known yet. */
  velocity: readonly [number, number, number] | null;
  /** The local player's camera heading; null for every other character. */
  camera_yaw: number | null;
  /** The local player's bow is up in the aim, and points where the camera does. */
  aiming_bow: boolean;
  /** The heading of the emote the character is acting out; null when none plays. */
  emote_facing_yaw: number | null;
}

/** The heading to turn toward, or null to keep facing the same way. */
export function pickCharacterFacing(inputs: ICharacterFacingInputs): number | null {
  const velocity = inputs.velocity;
  if (!velocity) {
    return null;
  }
  if (inputs.aiming_bow && inputs.camera_yaw !== null) {
    // A bow up in the aim: face where it points, whichever way the archer
    // is walking (the legs strafe under the upper-body clip)
    return inputs.camera_yaw;
  }
  if (Math.hypot(velocity[0], velocity[2]) > CHARACTER_FACING_MOVING_SPEED) {
    return Math.atan2(velocity[0], velocity[2]);
  }
  if (inputs.emote_facing_yaw !== null) {
    return inputs.emote_facing_yaw;
  }
  // The local player turns to the camera, so the over-the-shoulder view keeps
  // looking at their back while they pan around (movement input is
  // camera-relative, so this agrees with the heading they set off in);
  // anyone else (null) stays as they are
  return inputs.camera_yaw;
}
