import { beforeEach, describe, expect, test } from "bun:test";
import useGamepadStore, { isSameGamepadMovement } from "./useGamepadStore";
import { IDLE_GAMEPAD_MOVEMENT_INPUT } from "@/game/controls/movement-intent";

describe("useGamepadStore", () => {
  beforeEach(() => {
    useGamepadStore.getState().disconnect();
  });

  test("an unchanged frame's movement writes nothing", () => {
    const movement = { stick: { x: 0.5, y: 0.5 }, jump: false, crouch: false, sprint: false };
    useGamepadStore.getState().setMovement(movement);
    let notified: number = 0;
    const unsubscribe = useGamepadStore.subscribe(() => {
      notified += 1;
    });
    useGamepadStore.getState().setMovement({ ...movement, stick: { x: 0.5, y: 0.5 } });
    useGamepadStore.getState().setActive(false);
    useGamepadStore.getState().setConnected("xbox");
    useGamepadStore.getState().setConnected("xbox");
    unsubscribe();
    expect(notified).toBe(1);
  });

  test("letting go keeps the crouch toggle; losing the pad forgets everything", () => {
    useGamepadStore.getState().setConnected("playstation");
    useGamepadStore.getState().setActive(true);
    useGamepadStore.getState().setMovement({ stick: { x: 0, y: 1 }, jump: true, crouch: true, sprint: true });
    useGamepadStore.getState().release();
    expect(useGamepadStore.getState().movement).toEqual({ ...IDLE_GAMEPAD_MOVEMENT_INPUT, crouch: true });
    expect(useGamepadStore.getState().active).toBeTrue();
    useGamepadStore.getState().disconnect();
    expect(useGamepadStore.getState()).toMatchObject({
      connected: false,
      active: false,
      movement: IDLE_GAMEPAD_MOVEMENT_INPUT,
    });
  });

  test("compares sticks by value", () => {
    const a = { stick: { x: 0.1, y: 0.2 }, jump: false, crouch: false, sprint: false };
    expect(isSameGamepadMovement(a, { ...a, stick: { x: 0.1, y: 0.2 } })).toBeTrue();
    expect(isSameGamepadMovement(a, { ...a, stick: null })).toBeFalse();
    expect(isSameGamepadMovement(a, { ...a, sprint: true })).toBeFalse();
  });
});
