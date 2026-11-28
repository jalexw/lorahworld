import { describe, expect, test } from "bun:test";
import { applyKeyboardKey, keyboardKeyLabel } from "./keyboard-editing";

describe("applyKeyboardKey", () => {
  test("adds characters and spaces at the end, raised by the shift", () => {
    expect(applyKeyboardKey("Pa", { kind: "char", char: "d" }, false)).toBe("Pad");
    expect(applyKeyboardKey("", { kind: "char", char: "l" }, true)).toBe("L");
    expect(applyKeyboardKey("Sir", { kind: "space" }, false)).toBe("Sir ");
  });

  test("the backspace takes the last character off, whole", () => {
    expect(applyKeyboardKey("Pad", { kind: "backspace" }, false)).toBe("Pa");
    expect(applyKeyboardKey("é", { kind: "backspace" }, false)).toBe("");
    expect(applyKeyboardKey("", { kind: "backspace" }, false)).toBe("");
  });

  test("stops at the field's length limit (none at zero or below)", () => {
    expect(applyKeyboardKey("abc", { kind: "char", char: "d" }, false, 3)).toBe("abc");
    expect(applyKeyboardKey("abc", { kind: "space" }, false, 3)).toBe("abc");
    expect(applyKeyboardKey("abc", { kind: "char", char: "d" }, false, -1)).toBe("abcd");
  });

  test("shift and done change no text", () => {
    expect(applyKeyboardKey("x", { kind: "shift" }, false)).toBe("x");
    expect(applyKeyboardKey("x", { kind: "done" }, true)).toBe("x");
  });
});

describe("keyboardKeyLabel", () => {
  test("letters follow the shift; the specials have their glyphs", () => {
    expect(keyboardKeyLabel({ kind: "char", char: "q" }, true)).toBe("Q");
    expect(keyboardKeyLabel({ kind: "backspace" }, false)).toBe("⌫");
    expect(keyboardKeyLabel({ kind: "done" }, false)).toBe("Done");
  });
});
