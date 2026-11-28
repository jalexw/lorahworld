// keyboard-editing.ts
//
// What a key of the on-screen keyboard does to the text being typed: a
// character or a space goes on the end (raised by the shift key, and not
// past the field's length limit), the backspace takes the last character
// off. The shift key and done change no text (the keyboard handles them).
// Pure.

import type { TKeyboardKey } from "./keyboard-layout";

/** The text after `key`, for a field holding `value` that takes at most `maxLength` (none for ≤ 0). */
export function applyKeyboardKey(
  value: string,
  key: TKeyboardKey,
  shifted: boolean,
  maxLength: number = 0,
): string {
  const room: boolean = !(maxLength > 0) || Array.from(value).length < maxLength;
  switch (key.kind) {
    case "char":
      return room ? value + (shifted ? key.char.toUpperCase() : key.char) : value;
    case "space":
      return room ? `${value} ` : value;
    case "backspace":
      return Array.from(value).slice(0, -1).join("");
    case "shift":
    case "done":
      return value;
  }
}

/** The label a key is drawn with. */
export function keyboardKeyLabel(key: TKeyboardKey, shifted: boolean): string {
  switch (key.kind) {
    case "char":
      return shifted ? key.char.toUpperCase() : key.char;
    case "shift":
      return "⇧";
    case "backspace":
      return "⌫";
    case "space":
      return "space";
    case "done":
      return "Done";
  }
}
