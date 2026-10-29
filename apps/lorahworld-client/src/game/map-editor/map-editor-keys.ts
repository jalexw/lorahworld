// map-editor-keys.ts
//
// What the keyboard does for a map editor, as a pure lookup so the binding
// hook stays thin: P opens the panel, 1 / 2 / 3 take up the blocks, prefabs
// or terrain tool (the hotbar's digits are the map editor's — its items
// are not in hand), R turns the prefab a quarter turn (Shift+R back), and
// [ / ] shrink and grow the terrain brush.

import type { MapEditorTool } from "@/stores/useMapEditorStore";

export type TMapEditorKeyAction =
  | { kind: "toggle_panel" }
  | { kind: "select_tool"; tool: MapEditorTool }
  | { kind: "rotate"; direction: 1 | -1 }
  | { kind: "resize_brush"; by: 1 | -1 };

const TOOL_KEYS: Readonly<Record<string, MapEditorTool>> = {
  Digit1: "blocks",
  Numpad1: "blocks",
  Digit2: "prefabs",
  Numpad2: "prefabs",
  Digit3: "terrain",
  Numpad3: "terrain",
};

/** The map editor action a key press asks for, or null for a key it leaves alone. */
export function mapEditorKeyAction(code: string, shift: boolean): TMapEditorKeyAction | null {
  if (code === "KeyP") {
    return { kind: "toggle_panel" };
  }
  const tool: MapEditorTool | undefined = TOOL_KEYS[code];
  if (tool) {
    return { kind: "select_tool", tool };
  }
  if (code === "KeyR") {
    return { kind: "rotate", direction: shift ? -1 : 1 };
  }
  if (code === "BracketLeft") {
    return { kind: "resize_brush", by: -1 };
  }
  if (code === "BracketRight") {
    return { kind: "resize_brush", by: 1 };
  }
  return null;
}
