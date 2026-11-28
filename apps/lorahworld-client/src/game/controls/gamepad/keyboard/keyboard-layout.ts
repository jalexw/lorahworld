// keyboard-layout.ts
//
// The on-screen keyboard a gamepad types with: its rows of keys (each as
// wide as it is drawn, in key widths) and the cursor the D-pad moves over
// them — along a row, wrapping round its ends, and between rows to the key
// nearest above or below, rows being of different lengths. Pure.

import type { MenuDirection } from "../menu/spatial-navigation";

export type TKeyboardKey =
  | { readonly kind: "char"; readonly char: string }
  | { readonly kind: "shift" }
  | { readonly kind: "backspace" }
  | { readonly kind: "space" }
  | { readonly kind: "done" };

export interface IKeyboardKeySpot {
  readonly key: TKeyboardKey;
  /** How wide it is drawn, in key widths. */
  readonly width: number;
}

function chars(text: string): IKeyboardKeySpot[] {
  return Array.from(text).map((char) => ({ key: { kind: "char", char }, width: 1 }));
}

/** The keys, row by row (letters in lower case: the shift key raises them). */
export const KEYBOARD_ROWS: ReadonlyArray<ReadonlyArray<IKeyboardKeySpot>> = [
  chars("1234567890"),
  chars("qwertyuiop"),
  chars("asdfghjkl'"),
  [{ key: { kind: "shift" }, width: 1 }, ...chars("zxcvbnm-"), { key: { kind: "backspace" }, width: 1 }],
  [
    { key: { kind: "space" }, width: 7 },
    { key: { kind: "done" }, width: 3 },
  ],
];

export interface IKeyboardCursor {
  readonly row: number;
  readonly column: number;
}

/** Where the cursor rests as the keyboard opens: on q. */
export const KEYBOARD_HOME: IKeyboardCursor = Object.freeze({ row: 1, column: 0 });

/** The key under the cursor (null for a cursor off the keyboard). */
export function keyAt(cursor: IKeyboardCursor): TKeyboardKey | null {
  return KEYBOARD_ROWS[cursor.row]?.[cursor.column]?.key ?? null;
}

/** The horizontal centre of a row's key, in key widths from the row's left end. */
function keyCentre(row: ReadonlyArray<IKeyboardKeySpot>, column: number): number {
  let left: number = 0;
  for (let index = 0; index < column; index += 1) {
    left += row[index]?.width ?? 0;
  }
  return left + (row[column]?.width ?? 0) / 2;
}

/** The column of `row` whose key lies nearest `centre`. */
function nearestColumn(row: ReadonlyArray<IKeyboardKeySpot>, centre: number): number {
  let best: number = 0;
  let bestDistance: number = Number.POSITIVE_INFINITY;
  row.forEach((_spot, column) => {
    const distance: number = Math.abs(keyCentre(row, column) - centre);
    if (distance < bestDistance) {
      best = column;
      bestDistance = distance;
    }
  });
  return best;
}

/** The cursor moved one key `direction`: round a row's ends, to the nearest key of the next row. */
export function moveKeyboardCursor(cursor: IKeyboardCursor, direction: MenuDirection): IKeyboardCursor {
  const rows = KEYBOARD_ROWS;
  const row = rows[cursor.row];
  if (!row) {
    return KEYBOARD_HOME;
  }
  if (direction === "left" || direction === "right") {
    const step: number = direction === "right" ? 1 : -1;
    return { row: cursor.row, column: (((cursor.column + step) % row.length) + row.length) % row.length };
  }
  const nextRow: number = cursor.row + (direction === "down" ? 1 : -1);
  const next = rows[nextRow];
  if (!next) {
    return cursor;
  }
  return { row: nextRow, column: nearestColumn(next, keyCentre(row, cursor.column)) };
}
