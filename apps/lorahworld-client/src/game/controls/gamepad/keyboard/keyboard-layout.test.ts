import { describe, expect, test } from "bun:test";
import { KEYBOARD_HOME, KEYBOARD_ROWS, keyAt, moveKeyboardCursor } from "./keyboard-layout";

describe("the on-screen keyboard's layout", () => {
  test("opens on q, and every row is ten keys wide", () => {
    expect(keyAt(KEYBOARD_HOME)).toEqual({ kind: "char", char: "q" });
    for (const row of KEYBOARD_ROWS) {
      expect(row.reduce((width, spot) => width + spot.width, 0)).toBe(10);
    }
  });

  test("has the keys a name needs", () => {
    const keys = KEYBOARD_ROWS.flat().map((spot) => spot.key);
    for (const kind of ["shift", "backspace", "space", "done"] as const) {
      expect(keys.some((key) => key.kind === kind)).toBeTrue();
    }
    expect(keys.filter((key) => key.kind === "char")).toHaveLength(38);
  });
});

describe("moveKeyboardCursor", () => {
  test("goes along a row, round its ends", () => {
    expect(keyAt(moveKeyboardCursor(KEYBOARD_HOME, "right"))).toEqual({ kind: "char", char: "w" });
    expect(keyAt(moveKeyboardCursor(KEYBOARD_HOME, "left"))).toEqual({ kind: "char", char: "p" });
  });

  test("goes up and down to the nearest key of the next row", () => {
    expect(keyAt(moveKeyboardCursor(KEYBOARD_HOME, "up"))).toEqual({ kind: "char", char: "1" });
    expect(keyAt(moveKeyboardCursor(KEYBOARD_HOME, "down"))).toEqual({ kind: "char", char: "a" });
    // From the bottom-left letters into the wide space bar, and from its
    // right end onto Done
    const zRow = { row: 3, column: 1 };
    expect(keyAt(moveKeyboardCursor(zRow, "down"))).toEqual({ kind: "space" });
    expect(keyAt(moveKeyboardCursor({ row: 3, column: 9 }, "down"))).toEqual({ kind: "done" });
    // ...and back up from Done to the keys above it
    expect(moveKeyboardCursor({ row: 4, column: 1 }, "up").row).toBe(3);
  });

  test("stays put at the top and bottom", () => {
    expect(moveKeyboardCursor({ row: 0, column: 4 }, "up")).toEqual({ row: 0, column: 4 });
    expect(moveKeyboardCursor({ row: 4, column: 0 }, "down")).toEqual({ row: 4, column: 0 });
  });
});
