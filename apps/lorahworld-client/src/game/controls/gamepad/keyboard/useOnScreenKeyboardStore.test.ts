import { afterEach, describe, expect, test } from "bun:test";
import useOnScreenKeyboardStore, { type TypedField } from "./useOnScreenKeyboardStore";
import { KEYBOARD_HOME } from "./keyboard-layout";

/** A stand-in for the field: the store only reads its value. */
function field(value: string): TypedField {
  return { value } as unknown as TypedField;
}

afterEach(() => {
  useOnScreenKeyboardStore.getState().close();
});

describe("useOnScreenKeyboardStore", () => {
  test("opens on its home key, shifted for an empty field so a name starts with a capital", () => {
    useOnScreenKeyboardStore.getState().open(field(""));
    expect(useOnScreenKeyboardStore.getState()).toMatchObject({ cursor: KEYBOARD_HOME, shifted: true });
    useOnScreenKeyboardStore.getState().open(field("Lo"));
    expect(useOnScreenKeyboardStore.getState().shifted).toBeFalse();
  });

  test("moves its cursor, and closes", () => {
    const typed = field("");
    useOnScreenKeyboardStore.getState().open(typed);
    useOnScreenKeyboardStore.getState().move("down");
    expect(useOnScreenKeyboardStore.getState().cursor).toEqual({ row: 2, column: 0 });
    expect(useOnScreenKeyboardStore.getState().field).toBe(typed);
    useOnScreenKeyboardStore.getState().close();
    expect(useOnScreenKeyboardStore.getState().field).toBeNull();
  });
});
