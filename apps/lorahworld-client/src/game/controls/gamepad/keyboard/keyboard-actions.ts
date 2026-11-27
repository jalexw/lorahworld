"use client";

// keyboard-actions.ts
//
// The on-screen keyboard's keys acting on the field it types into. The
// field is set the way a typed character sets it — through the input's own
// value setter, then an `input` event — so a React-controlled field's
// `onChange` sees the change as if it were typed.

import useOnScreenKeyboardStore, { type TypedField } from "./useOnScreenKeyboardStore";
import { applyKeyboardKey } from "./keyboard-editing";
import { keyAt, type TKeyboardKey } from "./keyboard-layout";

/** Put `value` into `field` as typing would, the caret at its end. */
export function setFieldValue(field: TypedField, value: string): void {
  const prototype: object =
    field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
  if (setter) {
    setter.call(field, value);
  } else {
    field.value = value;
  }
  field.dispatchEvent(new Event("input", { bubbles: true }));
  try {
    field.setSelectionRange(value.length, value.length);
  } catch {
    // Not every input type has a caret
  }
}

/** Close the keyboard, the focus left on (or handed back to) its field. */
export function closeOnScreenKeyboard(): void {
  const { field, close } = useOnScreenKeyboardStore.getState();
  close();
  if (field?.isConnected) {
    field.focus({ preventScroll: true });
  }
}

/** Type `key` into the open keyboard's field. */
export function typeKeyboardKey(key: TKeyboardKey): void {
  const keyboard = useOnScreenKeyboardStore.getState();
  const field: TypedField | null = keyboard.field;
  if (!field) {
    return;
  }
  if (key.kind === "shift") {
    keyboard.setShifted(!keyboard.shifted);
    return;
  }
  if (key.kind === "done") {
    closeOnScreenKeyboard();
    return;
  }
  const next: string = applyKeyboardKey(field.value, key, keyboard.shifted, field.maxLength);
  if (next !== field.value) {
    setFieldValue(field, next);
  }
  // The shift raises one letter, as a phone's does
  if (key.kind === "char" && keyboard.shifted) {
    keyboard.setShifted(false);
  }
}

/** Type the key under the keyboard's cursor. */
export function typeKeyboardCursorKey(): void {
  const key: TKeyboardKey | null = keyAt(useOnScreenKeyboardStore.getState().cursor);
  if (key) {
    typeKeyboardKey(key);
  }
}
