import { create } from "zustand";
import type { MenuDirection } from "../menu/spatial-navigation";
import { KEYBOARD_HOME, moveKeyboardCursor, type IKeyboardCursor } from "./keyboard-layout";

export type TypedField = HTMLInputElement | HTMLTextAreaElement;

export interface IOnScreenKeyboardStore {
  /** The field being typed into; null while the keyboard is closed. */
  field: TypedField | null;
  /** The key the D-pad rests on. */
  cursor: IKeyboardCursor;
  /** The shift key: the next letter is a capital (on by itself for an empty field). */
  shifted: boolean;
  open: (field: TypedField) => void;
  close: () => void;
  move: (direction: MenuDirection) => void;
  setShifted: (shifted: boolean) => void;
}

/**
 * The on-screen keyboard a gamepad types with on the pages outside the
 * game: which field it types into (the field keeps the focus — the
 * keyboard moves a cursor of its own, so a dialog's focus trap or a
 * popover that closes when the focus leaves it never notices), where its
 * cursor rests, and the shift key. Opened by the pad's confirm on a text
 * field (`menu-focus.ts`, `IMenuActionScope.typeInto`).
 */
const useOnScreenKeyboardStore = create<IOnScreenKeyboardStore>((set) => ({
  field: null,
  cursor: KEYBOARD_HOME,
  shifted: false,
  open: (field: TypedField) => set({ field, cursor: KEYBOARD_HOME, shifted: field.value.length === 0 }),
  close: () => set((state) => (state.field === null ? state : { field: null, shifted: false })),
  move: (direction: MenuDirection) =>
    set((state) => ({ cursor: moveKeyboardCursor(state.cursor, direction) })),
  setShifted: (shifted: boolean) => set((state) => (state.shifted === shifted ? state : { shifted })),
}));

export default useOnScreenKeyboardStore;
