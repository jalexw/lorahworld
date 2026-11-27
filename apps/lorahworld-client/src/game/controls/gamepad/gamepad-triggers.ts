// gamepad-triggers.ts
//
// The triggers are the two hands — the right one attacks, the left one
// uses — and they are analog: a press is the trigger pulled past one
// point and the release is it let back past a lower one, so a finger
// resting halfway cannot flicker a held bow draw or a mining swing on and
// off. Pure.

/** Pulled this far (of its travel) a trigger presses its hand. */
export const GAMEPAD_TRIGGER_PRESS_THRESHOLD = 0.5 as const satisfies number;

/** A pressed trigger lets go once eased back under this. */
export const GAMEPAD_TRIGGER_RELEASE_THRESHOLD = 0.3 as const satisfies number;

/** Whether a trigger at `travel` (0–1) holds its hand, given whether it held it last frame. */
export function isTriggerHeld(travel: number, wasHeld: boolean): boolean {
  return wasHeld
    ? travel > GAMEPAD_TRIGGER_RELEASE_THRESHOLD
    : travel >= GAMEPAD_TRIGGER_PRESS_THRESHOLD;
}
