"use client";

import type { ReactElement } from "react";
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@schemavaults/ui";
import GameDialogContent from "@/game/hud/dialog/GameDialogContent";
import GameDialogClose from "@/game/hud/dialog/GameDialogClose";
import useMapEditorStore, { MAP_EDITOR_TOOLS, type MapEditorTool } from "@/stores/useMapEditorStore";
import MapEditorPalette from "./MapEditorPalette";
import MapEditorPrefabList from "./MapEditorPrefabList";
import MapEditorTerrainTools from "./MapEditorTerrainTools";
import { MAP_EDITOR_TOOL_LABELS } from "./map-editor-tool-labels";

const TOOL_PANES: Record<MapEditorTool, () => ReactElement> = {
  blocks: MapEditorPalette,
  prefabs: MapEditorPrefabList,
  terrain: MapEditorTerrainTools,
};

/**
 * The map editor's panel (P, or the toolbar's Palette button): a tab
 * per tool — the block palette, the prefabs, the terrain brushes — where
 * what each hand does is chosen. Only for a player whose game mode edits
 * the map; one of the menu dialogs, so the game's controls pause while it
 * is open.
 */
export default function MapEditorDialog(): ReactElement {
  const open = useMapEditorStore((state) => state.open);
  const setOpen = useMapEditorStore((state) => state.setOpen);
  const tool = useMapEditorStore((state) => state.tool);
  const selectTool = useMapEditorStore((state) => state.selectTool);
  const Pane = TOOL_PANES[tool];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <GameDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">Map Editor</DialogTitle>
          <DialogDescription>
            Build anywhere, even where building is disabled: nothing is carried and nothing drops. Press P or Esc to
            close.
          </DialogDescription>
        </DialogHeader>
        <div role="tablist" aria-label="Map editor tools" className="flex flex-row flex-wrap gap-2">
          {MAP_EDITOR_TOOLS.map((id) => (
            <Button
              key={id}
              role="tab"
              aria-selected={id === tool}
              variant={id === tool ? "default" : "outline"}
              size="sm"
              onClick={(): void => selectTool(id)}
              className="pointer-events-auto hover:cursor-pointer"
            >
              {MAP_EDITOR_TOOL_LABELS[id].name}
              <span className="ml-1 text-[10px] opacity-70">{MAP_EDITOR_TOOL_LABELS[id].key}</span>
            </Button>
          ))}
        </div>
        <Pane />
        <DialogFooter>
          <GameDialogClose asChild>
            <Button className="pointer-events-auto hover:cursor-pointer">Close</Button>
          </GameDialogClose>
        </DialogFooter>
      </GameDialogContent>
    </Dialog>
  );
}
