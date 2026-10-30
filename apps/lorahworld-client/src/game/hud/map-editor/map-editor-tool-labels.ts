// map-editor-tool-labels.ts
//
// What the map editor's panel and toolbar call each tool, and what each
// hand does with it (the hints under the toolbar). Pure.

import type { MapEditorTool } from "@/stores/useMapEditorStore";

export interface IMapEditorToolLabel {
  name: string;
  /** The digit that takes it up. */
  key: string;
  hint: string;
}

export const MAP_EDITOR_TOOL_LABELS: Record<MapEditorTool, IMapEditorToolLabel> = {
  blocks: {
    name: "Blocks",
    key: "1",
    hint: "Right click places · Left click breaks · Middle click picks the block",
  },
  prefabs: {
    name: "Prefabs",
    key: "2",
    hint: "Right click sets it down · R turns it · Left click breaks blocks",
  },
  terrain: {
    name: "Terrain",
    key: "3",
    hint: "Hold left click to stroke the brush · [ and ] size it",
  },
};
