import { describe, expect, test } from "bun:test";
import { mapEditorKeyAction } from "./map-editor-keys";

describe("the map editor's keys", () => {
  test("open the panel, pick tools, turn prefabs and size the brush", () => {
    expect(mapEditorKeyAction("KeyP", false)).toEqual({ kind: "toggle_panel" });
    expect(mapEditorKeyAction("Digit1", false)).toEqual({ kind: "select_tool", tool: "blocks" });
    expect(mapEditorKeyAction("Numpad2", false)).toEqual({ kind: "select_tool", tool: "prefabs" });
    expect(mapEditorKeyAction("Digit3", false)).toEqual({ kind: "select_tool", tool: "terrain" });
    expect(mapEditorKeyAction("KeyR", false)).toEqual({ kind: "rotate", direction: 1 });
    expect(mapEditorKeyAction("KeyR", true)).toEqual({ kind: "rotate", direction: -1 });
    expect(mapEditorKeyAction("BracketLeft", false)).toEqual({ kind: "resize_brush", by: -1 });
    expect(mapEditorKeyAction("BracketRight", false)).toEqual({ kind: "resize_brush", by: 1 });
  });

  test("leave every other key alone", () => {
    for (const code of ["KeyW", "Digit4", "KeyI", "KeyB", "Space", "Escape"]) {
      expect(mapEditorKeyAction(code, false)).toBeNull();
    }
  });
});
