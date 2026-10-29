"use client";

import type { ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import { getPrefabDefinition } from "@lorahworld/common/Prefabs";
import { TERRAIN_BRUSH_TOOLS } from "@lorahworld/common/MapEditor";
import useMapEditorStore, { MAP_EDITOR_TOOLS, type MapEditorTool } from "@/stores/useMapEditorStore";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import { MAP_EDITOR_TOOL_LABELS } from "./map-editor-tool-labels";

/** What the tool in hand is set to, in a few words. */
function useToolSetting(tool: MapEditorTool): string {
  const block_type = useMapEditorStore((state) => state.block_type);
  const prefab_id = useMapEditorStore((state) => state.prefab_id);
  const brush = useMapEditorStore((state) => state.brush);
  const radius = useMapEditorStore((state) => state.radius);
  switch (tool) {
    case "blocks":
      return getBlockTypeDefinition(block_type).display_name;
    case "prefabs":
      return getPrefabDefinition(prefab_id).display_name;
    case "terrain":
      return `${TERRAIN_BRUSH_TOOLS[brush].display_name} · radius ${radius}`;
  }
}

/**
 * In place of the hotbar while the local player edits the map: the three
 * tools (1-3, or a tap), what the one in hand is set to, a button to the
 * panel (P) and what each hand does with it.
 */
export default function MapEditorToolbar(): ReactElement {
  const tool = useMapEditorStore((state) => state.tool);
  const { selectTool, togglePanel } = useMapEditorStore.getState();
  const compact: boolean = useTouchControlsStore((state) => state.enabled);
  const setting: string = useToolSetting(tool);

  return (
    <div
      className={cn(
        "absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2",
        "flex flex-col items-center gap-1",
      )}
    >
      <div role="toolbar" aria-label="Map editor tools" className="flex flex-row items-center gap-1 rounded-lg bg-black/40 p-1 backdrop-blur-sm">
        {MAP_EDITOR_TOOLS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === tool}
            onClick={(): void => selectTool(id)}
            className={cn(
              "pointer-events-auto rounded-md border-2 px-2 py-1 text-xs font-semibold text-white hover:cursor-pointer",
              id === tool ? "border-yellow-400 bg-black/60" : "border-gray-400/60 hover:border-gray-200",
            )}
          >
            <span className="mr-1 text-[10px] text-white/70">{MAP_EDITOR_TOOL_LABELS[id].key}</span>
            {MAP_EDITOR_TOOL_LABELS[id].name}
          </button>
        ))}
        <span className="max-w-[12rem] truncate px-2 text-xs text-white/90" aria-live="polite">
          {setting}
        </span>
        <button
          type="button"
          onClick={togglePanel}
          className="pointer-events-auto rounded-md border-2 border-gray-400/60 px-2 py-1 text-xs font-semibold text-white hover:cursor-pointer hover:border-gray-200"
        >
          Palette <span className="text-[10px] text-white/70">P</span>
        </button>
      </div>
      {!compact && (
        <p className="pointer-events-none select-none rounded bg-black/40 px-2 py-0.5 text-[11px] text-white/80">
          {MAP_EDITOR_TOOL_LABELS[tool].hint}
        </p>
      )}
    </div>
  );
}
