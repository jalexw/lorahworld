// fake-gamepad.ts
//
// A plain-object stand-in for the Gamepad API's `Gamepad`, for the tests:
// name the buttons held, the sticks' axes (the API's own convention — y
// grows toward the player) and the triggers' travel.

import {
  GAMEPAD_BUTTONS,
  readGamepadSnapshot,
  type GamepadButtonName,
  type IGamepadLike,
  type IGamepadSnapshot,
} from "./gamepad-snapshot";

export interface IFakeGamepadInput {
  held?: readonly GamepadButtonName[];
  /** Left x, left y, right x, right y — as the API reports them. */
  axes?: readonly [number, number, number, number];
  leftTrigger?: number;
  rightTrigger?: number;
  index?: number;
  id?: string;
  mapping?: string;
  connected?: boolean;
}

const TRIGGER_INDICES: Readonly<Record<number, "leftTrigger" | "rightTrigger">> = {
  6: "leftTrigger",
  7: "rightTrigger",
};

export function fakeGamepad(input: IFakeGamepadInput = {}): IGamepadLike {
  const held = new Set<GamepadButtonName>(input.held ?? []);
  return {
    id: input.id ?? "Xbox 360 Controller (XInput STANDARD GAMEPAD)",
    index: input.index ?? 0,
    connected: input.connected ?? true,
    mapping: input.mapping ?? "standard",
    axes: [...(input.axes ?? [0, 0, 0, 0])],
    buttons: GAMEPAD_BUTTONS.map((name: GamepadButtonName, index: number) => {
      const trigger = TRIGGER_INDICES[index];
      const value: number = trigger !== undefined ? (input[trigger] ?? (held.has(name) ? 1 : 0)) : held.has(name) ? 1 : 0;
      return { pressed: held.has(name) || (trigger !== undefined && value >= 0.5), value };
    }),
  };
}

export function fakeSnapshot(input: IFakeGamepadInput = {}): IGamepadSnapshot {
  return readGamepadSnapshot(fakeGamepad(input));
}
