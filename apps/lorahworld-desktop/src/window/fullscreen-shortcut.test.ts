import { describe, expect, test } from "bun:test";
import { isFullscreenToggle, type KeyPress } from "./fullscreen-shortcut";

function press(key: string, modifiers: Partial<KeyPress> = {}): KeyPress {
  return {
    type: "keyDown",
    key,
    alt: false,
    control: false,
    meta: false,
    shift: false,
    ...modifiers,
  };
}

describe("isFullscreenToggle", () => {
  test("F11 and Alt+Enter toggle on every platform", () => {
    for (const platform of ["win32", "linux", "darwin"]) {
      expect(isFullscreenToggle(press("F11"), platform)).toBe(true);
      expect(isFullscreenToggle(press("Enter", { alt: true }), platform)).toBe(true);
    }
  });

  test("Ctrl+Cmd+F is the Mac's own shortcut", () => {
    expect(isFullscreenToggle(press("f", { control: true, meta: true }), "darwin")).toBe(true);
    expect(isFullscreenToggle(press("F", { control: true, meta: true }), "darwin")).toBe(true);
    expect(isFullscreenToggle(press("f", { control: true, meta: true }), "win32")).toBe(false);
  });

  test("the game's own keys are left alone", () => {
    for (const input of [
      press("Enter"),
      press("f"),
      press("F11", { shift: true }),
      press("Enter", { alt: true, control: true }),
      press("F10"),
    ]) {
      expect(isFullscreenToggle(input, "win32")).toBe(false);
    }
  });

  test("only the press itself, not the release or a held key", () => {
    expect(isFullscreenToggle(press("F11", { type: "keyUp" }), "linux")).toBe(false);
    expect(isFullscreenToggle(press("F11", { isAutoRepeat: true }), "linux")).toBe(false);
  });
});
