// gamepad-active-pad.ts
//
// Which of the connected pads the game listens to, and whether a pad is
// being played with at all. One pad steers at a time: the one already in
// use while it keeps being used, otherwise whichever is touched — so a
// second controller picked up takes over, and a pad merely left plugged in
// never fights the one in hand. Pure.

import { joystickMagnitude } from "../virtual-joystick";
import {
  hasStandardMapping,
  readGamepadSnapshot,
  type IGamepadLike,
  type IGamepadSnapshot,
} from "./gamepad-snapshot";
import { GAMEPAD_LOOK_DEAD_ZONE, GAMEPAD_WALK_DEAD_ZONE } from "./gamepad-sticks";
import { GAMEPAD_TRIGGER_PRESS_THRESHOLD } from "./gamepad-triggers";

/**
 * Whether the pad shows a deliberate input: a button held, a stick pushed
 * past its dead zone, a trigger pulled to its press. A resting pad's
 * drifting sticks and triggers do not count.
 */
export function hasDeliberateInput(snapshot: IGamepadSnapshot): boolean {
  return (
    snapshot.held.size > 0 ||
    joystickMagnitude(snapshot.leftStick) >= GAMEPAD_WALK_DEAD_ZONE ||
    joystickMagnitude(snapshot.rightStick) > GAMEPAD_LOOK_DEAD_ZONE ||
    snapshot.leftTrigger >= GAMEPAD_TRIGGER_PRESS_THRESHOLD ||
    snapshot.rightTrigger >= GAMEPAD_TRIGGER_PRESS_THRESHOLD
  );
}

export interface IActiveGamepad {
  pad: IGamepadLike;
  snapshot: IGamepadSnapshot;
}

/**
 * The pad to read this frame from `navigator.getGamepads()`'s list (holes
 * and all), given the index of the one read last frame: that one while it
 * is in use or nothing else is, else the first in use, else the first
 * standard-mapped pad connected; null with none.
 */
export function pickActiveGamepad(
  pads: ReadonlyArray<IGamepadLike | null | undefined>,
  previousIndex: number | null,
): IActiveGamepad | null {
  const candidates: IActiveGamepad[] = pads
    .filter((pad): pad is IGamepadLike => !!pad && hasStandardMapping(pad))
    .map((pad) => ({ pad, snapshot: readGamepadSnapshot(pad) }));
  const previous: IActiveGamepad | undefined = candidates.find(
    (candidate) => candidate.pad.index === previousIndex,
  );
  if (previous && hasDeliberateInput(previous.snapshot)) {
    return previous;
  }
  const inUse: IActiveGamepad | undefined = candidates.find((candidate) =>
    hasDeliberateInput(candidate.snapshot),
  );
  return inUse ?? previous ?? candidates[0] ?? null;
}
