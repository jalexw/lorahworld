import { beforeEach, describe, expect, test } from "bun:test";
import useTouchInputStore from "./useTouchInputStore";

describe("useTouchInputStore", () => {
  beforeEach(() => {
    useTouchInputStore.setState({ stick: null, jump: false, crouch: false, interacted: false });
  });

  test("starts with nothing held", () => {
    const { stick, jump, crouch } = useTouchInputStore.getState();
    expect(stick).toBeNull();
    expect(jump).toBe(false);
    expect(crouch).toBe(false);
  });

  test("the stick, the jump button and the crouch toggle are tracked", () => {
    const store = useTouchInputStore.getState();
    store.setStick({ x: 0.3, y: 0.8 });
    store.setJump(true);
    store.toggleCrouch();
    expect(useTouchInputStore.getState()).toMatchObject({
      stick: { x: 0.3, y: 0.8 },
      jump: true,
      crouch: true,
    });
    useTouchInputStore.getState().toggleCrouch();
    expect(useTouchInputStore.getState().crouch).toBe(false);
  });

  test("the first use is remembered, so the hint can go away", () => {
    expect(useTouchInputStore.getState().interacted).toBe(false);
    useTouchInputStore.getState().markInteracted();
    expect(useTouchInputStore.getState().interacted).toBe(true);
  });

  test("release lets go of the stick and the jump button but keeps the crouch toggle", () => {
    const store = useTouchInputStore.getState();
    store.setStick({ x: 0, y: 1 });
    store.setJump(true);
    store.setCrouch(true);
    useTouchInputStore.getState().release();
    expect(useTouchInputStore.getState()).toMatchObject({ stick: null, jump: false, crouch: true });
  });
});
